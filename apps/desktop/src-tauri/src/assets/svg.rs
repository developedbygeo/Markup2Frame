use resvg::tiny_skia::{Pixmap, Transform};
use resvg::usvg::{FontdbResolver, ImageHrefResolver, Options, Resolvers, Tree};

use super::prepared::{PreparedImage, StoredFormat, MAX_SIDE};
use super::skip::SkipReason;

const SNIFFED_BYTES: usize = 1024;
const SHARPNESS_SCALE: f32 = 2.0;

pub fn looks_like_svg(bytes: &[u8]) -> bool {
    let start = &bytes[..bytes.len().min(SNIFFED_BYTES)];
    String::from_utf8_lossy(start).contains("<svg")
}

pub fn rasterize_svg(bytes: &[u8]) -> Result<PreparedImage, SkipReason> {
    let fonts = FontdbResolver::system();
    let resolvers = Resolvers {
        font: &fonts,
        image_href: ImageHrefResolver {
            resolve_data: ImageHrefResolver::default_data_resolver(),
            resolve_string: Box::new(|_href, _options, _resolvers| None),
        },
    };
    let tree = Tree::from_data(bytes, &Options::default(), &resolvers)
        .map_err(|_| SkipReason::Unreadable)?;

    let size = tree.size();
    let longer_side = size.width().max(size.height());
    let scale = SHARPNESS_SCALE.min(MAX_SIDE as f32 / longer_side);
    let width = (size.width() * scale).ceil() as u32;
    let height = (size.height() * scale).ceil() as u32;

    let mut pixmap = Pixmap::new(width, height).ok_or(SkipReason::Unreadable)?;
    resvg::render(
        &tree,
        Transform::from_scale(scale, scale),
        &mut pixmap.as_mut(),
    );

    Ok(PreparedImage {
        bytes: pixmap.encode_png().map_err(|_| SkipReason::Unreadable)?,
        format: StoredFormat::Png,
        width,
        height,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::GenericImageView;

    const RED_SQUARE: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" width="10" height="6"><rect width="10" height="6" fill="#ff0000"/></svg>"##;

    #[test]
    fn recognises_svg_with_or_without_an_xml_declaration() {
        assert!(looks_like_svg(RED_SQUARE.as_bytes()));
        assert!(looks_like_svg(
            format!("<?xml version=\"1.0\"?>\n{RED_SQUARE}").as_bytes()
        ));
        assert!(!looks_like_svg(b"\x89PNG\r\n\x1a\n"));
    }

    #[test]
    fn renders_at_twice_the_size_for_sharpness() {
        let prepared = rasterize_svg(RED_SQUARE.as_bytes()).expect("rendered");

        assert_eq!(prepared.format, StoredFormat::Png);
        assert_eq!((prepared.width, prepared.height), (20, 12));
    }

    #[test]
    fn renders_the_drawing() {
        let prepared = rasterize_svg(RED_SQUARE.as_bytes()).expect("rendered");

        let png = image::load_from_memory(&prepared.bytes).expect("valid png");

        assert_eq!(png.get_pixel(10, 6).0, [255, 0, 0, 255]);
    }

    #[test]
    fn never_renders_larger_than_the_limit() {
        let huge = r#"<svg xmlns="http://www.w3.org/2000/svg" width="8192" height="100"/>"#;

        let prepared = rasterize_svg(huge.as_bytes()).expect("rendered");

        assert_eq!((prepared.width, prepared.height), (MAX_SIDE, 50));
    }

    #[test]
    fn does_not_read_files_that_an_svg_links_to() {
        let linking = r#"<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"><image href="C:/Windows/Web/Wallpaper/Windows/img0.jpg" width="4" height="4"/></svg>"#;

        let prepared = rasterize_svg(linking.as_bytes()).expect("rendered");
        let png = image::load_from_memory(&prepared.bytes).expect("valid png");

        assert!(png.pixels().all(|(_, _, pixel)| pixel.0[3] == 0));
    }

    #[test]
    fn skips_markup_that_is_not_valid_svg() {
        assert_eq!(
            rasterize_svg(b"<svg><unclosed"),
            Err(SkipReason::Unreadable)
        );
    }
}
