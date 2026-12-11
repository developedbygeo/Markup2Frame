use std::path::PathBuf;
use std::sync::{Arc, PoisonError, RwLock};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::Value;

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
