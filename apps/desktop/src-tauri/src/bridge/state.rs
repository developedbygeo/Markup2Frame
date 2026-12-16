use std::path::PathBuf;
use std::sync::{Arc, PoisonError, RwLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::Notify;
use tokio::time::{timeout_at, Instant};

use super::published::PublishedTree;
use crate::secrets::BridgeToken;

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Ack {
    pub tree_etag: Option<String>,
    pub node_count: u32,
    #[serde(default)]
    pub warnings: Vec<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BridgeStatus {
    pub port: Option<u16>,
    pub last_seen_at: Option<u64>,
    pub last_ack: Option<Ack>,
}

pub type AckListener = Box<dyn Fn(&Ack) + Send + Sync>;

pub struct BridgeState {
    pub port: Option<u16>,
    pub asset_folder: PathBuf,
    token: RwLock<BridgeToken>,
    latest_tree: RwLock<Option<Arc<PublishedTree>>>,
    last_seen_at: RwLock<Option<u64>>,
    last_ack: RwLock<Option<Ack>>,
    ack_arrived: Notify,
    on_ack: AckListener,
}

impl BridgeState {
    pub fn new(
        token: BridgeToken,
        port: Option<u16>,
        asset_folder: PathBuf,
        on_ack: AckListener,
    ) -> Self {
        Self {
            port,
            asset_folder,
            token: RwLock::new(token),
            latest_tree: RwLock::default(),
            last_seen_at: RwLock::default(),
            last_ack: RwLock::default(),
            ack_arrived: Notify::new(),
            on_ack,
        }
    }

    pub fn token(&self) -> BridgeToken {
        read(&self.token).clone()
    }

    pub fn replace_token(&self, token: BridgeToken) {
        write(&self.token, token);
    }

    pub fn publish(&self, tree: Value, port: u16) -> Arc<PublishedTree> {
        let published = Arc::new(PublishedTree::new(tree, port));
        write(&self.latest_tree, Some(Arc::clone(&published)));
        published
    }

    pub fn latest_tree(&self) -> Option<Arc<PublishedTree>> {
        read(&self.latest_tree).clone()
    }

    pub fn mark_plugin_seen(&self) {
        let now = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map_or(0, |since_epoch| since_epoch.as_millis());
        write(&self.last_seen_at, u64::try_from(now).ok());
    }

    pub fn record_ack(&self, ack: Ack) {
        (self.on_ack)(&ack);
        write(&self.last_ack, Some(ack));
        self.ack_arrived.notify_waiters();
    }

    pub async fn wait_for_ack(&self, etag: &str, limit: Duration) -> Option<Ack> {
        let deadline = Instant::now() + limit;
        loop {
            let next_ack = self.ack_arrived.notified();
            tokio::pin!(next_ack);
            next_ack.as_mut().enable();

            let reported = read(&self.last_ack)
                .clone()
                .filter(|ack| ack.tree_etag.as_deref() == Some(etag));
            if reported.is_some() {
                return reported;
            }
            timeout_at(deadline, next_ack).await.ok()?;
        }
    }

    pub fn status(&self) -> BridgeStatus {
        BridgeStatus {
            port: self.port,
            last_seen_at: *read(&self.last_seen_at),
            last_ack: read(&self.last_ack).clone(),
        }
    }
}

fn read<T>(lock: &RwLock<T>) -> std::sync::RwLockReadGuard<'_, T> {
    lock.read().unwrap_or_else(PoisonError::into_inner)
}

fn write<T>(lock: &RwLock<T>, value: T) {
    *lock.write().unwrap_or_else(PoisonError::into_inner) = value;
}

#[cfg(test)]
mod tests {
    use super::*;

    const SHORT_WAIT: Duration = Duration::from_millis(50);
    const LONG_WAIT: Duration = Duration::from_secs(5);

    fn state() -> Arc<BridgeState> {
        let token = BridgeToken {
            value: "token".to_string(),
            is_saved: true,
        };
        Arc::new(BridgeState::new(
            token,
            Some(48123),
            std::env::temp_dir(),
            Box::new(|_| {}),
        ))
    }

    fn ack_for(etag: &str) -> Ack {
        Ack {
            tree_etag: Some(etag.to_string()),
            node_count: 1,
            warnings: Vec::new(),
            error: None,
        }
    }

    #[tokio::test]
    async fn returns_the_report_that_arrives_while_waiting() {
        let state = state();
        let waiting = Arc::clone(&state);
        let waiter = tokio::spawn(async move { waiting.wait_for_ack("\"sent\"", LONG_WAIT).await });

        tokio::task::yield_now().await;
        state.record_ack(ack_for("\"other\""));
        state.record_ack(ack_for("\"sent\""));

        assert_eq!(
            waiter.await.expect("waiter finished"),
            Some(ack_for("\"sent\""))
        );
    }

    #[tokio::test]
    async fn returns_a_report_that_arrived_before_waiting() {
        let state = state();
        state.record_ack(ack_for("\"sent\""));

        assert_eq!(
            state.wait_for_ack("\"sent\"", SHORT_WAIT).await,
            Some(ack_for("\"sent\""))
        );
    }

    #[tokio::test]
    async fn gives_up_when_no_report_for_the_tree_arrives() {
        let state = state();
        state.record_ack(ack_for("\"other\""));

        assert_eq!(state.wait_for_ack("\"sent\"", SHORT_WAIT).await, None);
    }
}
