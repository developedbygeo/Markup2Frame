use std::path::Path;

use serde::Deserialize;
use serde_json::Value;

use super::cache::{AssetCache, StoredAsset};
use super::raster::prepare_raster_image;
use super::rewrite::{apply_resolutions, ImageResolution};
use super::skip::SkipReason;
use super::source::load_image_bytes;
use super::svg::{looks_like_svg, rasterize_svg};
use crate::error::{AppError, AppResult, AssetCode};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Extraction {
    tree: Value,
    pending_images: Vec<PendingImage>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct PendingImage {
    asset_id: String,
    url: String,
}

pub fn resolve_assets(
    extraction: Value,
    workspace_root: &Path,
    cache: &AssetCache,
) -> AppResult<Value> {
    let Extraction {
        mut tree,
        pending_images,
    } = serde_json::from_value(extraction)
        .map_err(|_| AppError::asset(AssetCode::InvalidImageList, ""))?;

    let resolutions = pending_images
        .into_iter()
        .map(|image| {
            let outcome = store_image(&image.url, workspace_root, cache)?;
            Ok(ImageResolution {
                pending_id: image.asset_id,
                url: image.url,
                outcome,
            })
        })
        .collect::<AppResult<Vec<_>>>()?;

    apply_resolutions(&mut tree, &resolutions);
    Ok(tree)
}

fn store_image(
    url: &str,
    workspace_root: &Path,
    cache: &AssetCache,
) -> AppResult<Result<StoredAsset, SkipReason>> {
    let prepared = load_image_bytes(url, workspace_root).and_then(|bytes| {
        if looks_like_svg(&bytes) {
            rasterize_svg(&bytes)
        } else {
            prepare_raster_image(bytes)
        }
    });

    match prepared {
        Ok(image) => cache.store(&image).map(Ok),
        Err(reason) => Ok(Err(reason)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::workspace::paths::canonical_folder;
    use serde_json::json;
    use std::fs;
    use std::path::PathBuf;
    use tempfile::TempDir;

    const LOGO: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6"><rect width="10" height="6" fill="#ff0000"/></svg>"##;

    struct Fixture {
        _folder: TempDir,
        workspace_root: PathBuf,
        cache_folder: PathBuf,
        cache: AssetCache,
    }

    fn fixture() -> Fixture {
        let folder = tempfile::tempdir().expect("temp dir");
        let workspace = folder.path().join("workspace");
        let cache_folder = folder.path().join("cache");
        fs::create_dir_all(&workspace).expect("workspace");
        fs::write(workspace.join("logo.svg"), LOGO).expect("logo");

        Fixture {
            workspace_root: canonical_folder(&workspace).expect("canonical root"),
            cache: AssetCache::in_folder(&cache_folder).expect("cache"),
            cache_folder,
            _folder: folder,
        }
    }

    fn extraction(pending_images: Value) -> Value {
        json!({
            "tree": {
                "roots": [{
                    "id": "n1",
                    "fills": [],
                    "children": [
                        { "id": "n2", "fills": [{ "type": "IMAGE", "assetId": "pending:1", "scaleMode": "FILL" }] },
                        { "id": "n3", "fills": [{ "type": "IMAGE", "assetId": "pending:2", "scaleMode": "FIT" }] },
                    ],
                }],
                "assets": {},
                "warnings": [],
            },
            "pendingImages": pending_images,
        })
    }

    #[test]
    fn stores_workspace_images_and_skips_remote_ones() {
        let fixture = fixture();
        let pending = json!([
            { "assetId": "pending:1", "url": "http://m2f.localhost/logo.svg" },
            { "assetId": "pending:2", "url": "https://example.com/photo.png" },
        ]);

        let tree = resolve_assets(extraction(pending), &fixture.workspace_root, &fixture.cache)
            .expect("resolved");

        let children = &tree["roots"][0]["children"];
        let stored_id = children[0]["fills"][0]["assetId"].as_str().expect("id");
        assert!(stored_id.starts_with("sha256:"));
        assert_eq!(
            tree["assets"][stored_id],
            json!({ "mime": "image/png", "width": 20, "height": 12 })
        );
        assert_eq!(children[1]["fills"][0]["type"], "SOLID");
        assert_eq!(tree["warnings"][0]["nodeId"], "n3");
        assert_eq!(
            fs::read_dir(&fixture.cache_folder)
                .expect("listing")
                .count(),
            1
        );
    }

    #[test]
    fn rejects_an_image_list_it_cannot_read() {
        let fixture = fixture();
        let made_up = json!([{ "surprise": true }]);

        let result = resolve_assets(extraction(made_up), &fixture.workspace_root, &fixture.cache);

        assert_eq!(
            result,
            Err(AppError::asset(AssetCode::InvalidImageList, ""))
        );
    }
}
