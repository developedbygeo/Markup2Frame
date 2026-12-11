use std::net::{Ipv4Addr, TcpListener};
use std::ops::RangeInclusive;

use axum::Router;

pub const PORTS: RangeInclusive<u16> = 48123..=48126;

pub struct BoundListener {
    pub listener: TcpListener,
    pub port: u16,
}

pub fn bind_first_free_port(ports: RangeInclusive<u16>) -> Option<BoundListener> {
    ports.into_iter().find_map(|port| {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, port)).ok()?;
        listener.set_nonblocking(true).ok()?;
        let port = listener.local_addr().ok()?.port();

        Some(BoundListener { listener, port })
    })
}

pub async fn serve(listener: TcpListener, router: Router) -> std::io::Result<()> {
    let listener = tokio::net::TcpListener::from_std(listener)?;
    axum::serve(listener, router).await
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bridge::routes::router;
    use crate::bridge::state::BridgeState;
    use crate::secrets::BridgeToken;
    use std::io::{Read, Write};
    use std::net::TcpStream;
    use std::sync::Arc;

    const ANY_FREE_PORT: RangeInclusive<u16> = 0..=0;

    fn http_get(port: u16, path: &str, token: &str) -> String {
        let mut connection = TcpStream::connect((Ipv4Addr::LOCALHOST, port)).expect("connects");
        let request = format!(
            "GET {path} HTTP/1.1\r\nHost: localhost:{port}\r\nAuthorization: Bearer {token}\r\nConnection: close\r\n\r\n"
        );
        connection.write_all(request.as_bytes()).expect("sent");

        let mut response = String::new();
        connection.read_to_string(&mut response).expect("received");
        response
    }

    #[test]
    fn binds_to_the_loopback_address_only() {
        let bound = bind_first_free_port(ANY_FREE_PORT).expect("a free port");

        let address = bound.listener.local_addr().expect("address");

        assert!(address.ip().is_loopback());
        assert_eq!(address.port(), bound.port);
    }

    #[test]
    fn moves_on_to_the_next_port_when_one_is_taken() {
        let taken = bind_first_free_port(ANY_FREE_PORT).expect("a free port");
        let next_port = taken.port.checked_add(1).expect("room for another port");

        let bound = bind_first_free_port(taken.port..=next_port);

        assert!(bound.is_none_or(|bound| bound.port == next_port));
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn answers_real_http_requests() {
        let bound = bind_first_free_port(ANY_FREE_PORT).expect("a free port");
        let port = bound.port;
        let token = BridgeToken {
            value: "socket-token".to_string(),
            is_saved: true,
        };
        let state = BridgeState::new(token, Some(port), std::env::temp_dir(), Box::new(|_| {}));
        tokio::spawn(serve(bound.listener, router(Arc::new(state), port)));

        let authorized =
            tokio::task::spawn_blocking(move || http_get(port, "/health", "socket-token"))
                .await
                .expect("request finished");
        let unauthorized = tokio::task::spawn_blocking(move || http_get(port, "/health", "wrong"))
            .await
            .expect("request finished");

        assert!(authorized.starts_with("HTTP/1.1 200"), "{authorized}");
        assert!(unauthorized.starts_with("HTTP/1.1 401"), "{unauthorized}");
    }
}
