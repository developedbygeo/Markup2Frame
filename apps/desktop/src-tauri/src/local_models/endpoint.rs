use tauri::Url;

use crate::error::{AppError, AppResult, LocalModelsCode};

pub const DEFAULT_ENDPOINT: &str = "http://localhost:1234";

const LOOPBACK_HOSTS: &[&str] = &["localhost", "127.0.0.1"];

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LocalEndpoint {
    origin: String,
}

impl LocalEndpoint {
    pub fn parse(address: Option<&str>) -> AppResult<Self> {
        let address = address.unwrap_or(DEFAULT_ENDPOINT).trim();
        let not_local = || AppError::local_models(LocalModelsCode::EndpointNotLocal, address);

        let url = Url::parse(address).map_err(|_| not_local())?;
        let host = url.host_str().unwrap_or_default();
        let port = url.port_or_known_default().ok_or_else(not_local)?;

        let is_plain_http = url.scheme() == "http";
        let is_this_computer = LOOPBACK_HOSTS.contains(&host);
        let is_bare_address = url.username().is_empty()
            && url.password().is_none()
            && matches!(url.path(), "" | "/")
            && url.query().is_none()
            && url.fragment().is_none();

        if is_plain_http && is_this_computer && is_bare_address {
            Ok(Self {
                origin: format!("http://{host}:{port}"),
            })
        } else {
            Err(not_local())
        }
    }

    pub fn origin(&self) -> &str {
        &self.origin
    }

    pub fn url(&self, path: &str) -> String {
        format!("{}{path}", self.origin)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_the_lm_studio_default_when_no_address_is_given() {
        let endpoint = LocalEndpoint::parse(None).expect("valid");

        assert_eq!(endpoint.origin(), "http://localhost:1234");
    }

    #[test]
    fn accepts_loopback_addresses_and_drops_a_trailing_slash() {
        for (address, origin) in [
            ("http://localhost:1234/", "http://localhost:1234"),
            (" http://127.0.0.1:8080 ", "http://127.0.0.1:8080"),
            ("http://localhost", "http://localhost:80"),
        ] {
            let endpoint = LocalEndpoint::parse(Some(address)).expect("valid");

            assert_eq!(endpoint.origin(), origin, "{address}");
        }
    }

    #[test]
    fn builds_urls_below_the_origin() {
        let endpoint = LocalEndpoint::parse(None).expect("valid");

        assert_eq!(
            endpoint.url("/v1/models"),
            "http://localhost:1234/v1/models"
        );
    }

    #[test]
    fn rejects_addresses_that_could_leave_this_computer() {
        for address in [
            "http://example.com:1234",
            "https://localhost:1234",
            "http://localhost.evil.test:1234",
            "http://user:secret@localhost:1234",
            "http://localhost:1234/redirect?to=elsewhere",
            "http://192.168.1.10:1234",
            "localhost:1234",
            "not an address",
            "",
        ] {
            assert_eq!(
                LocalEndpoint::parse(Some(address)),
                Err(AppError::local_models(
                    LocalModelsCode::EndpointNotLocal,
                    address.trim()
                )),
                "{address}"
            );
        }
    }
}
