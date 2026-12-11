use std::io::Cursor;

use image::imageops::FilterType;
use image::{ImageFormat, ImageReader};

use super::prepared::{PreparedImage, StoredFormat, MAX_SIDE};
use super::skip::SkipReason;

pub fn prepare_raster_image(bytes: Vec<u8>) -> Result<PreparedImage, SkipReason> {
    let format = image::guess_format(&bytes).map_err(|_| SkipReason::UnsupportedFormat)?;
    let (width, height) = ImageReader::with_format(Cursor::new(&bytes), format)
        .into_dimensions()
        .map_err(|_| SkipReason::Unreadable)?;

    let fits = width.max(height) <= MAX_SIDE;
    match StoredFormat::of(format) {
        Some(stored_format) if fits => Ok(PreparedImage {
            bytes,
            format: stored_format,
            width,
            height,
        }),
        _ => convert_to_png(&bytes, format),
    }
}

fn convert_to_png(bytes: &[u8], format: ImageFormat) -> Result<PreparedImage, SkipReason> {
    let decoded = ImageReader::with_format(Cursor::new(bytes), format)
        .decode()
        .map_err(|_| SkipReason::Unreadable)?;

    let is_too_large = decoded.width().max(decoded.height()) > MAX_SIDE;
    let sized = if is_too_large {
        decoded.resize(MAX_SIDE, MAX_SIDE, FilterType::Lanczos3)
    } else {
        decoded
    };

    let mut png = Cursor::new(Vec::new());
    sized
        .write_to(&mut png, ImageFormat::Png)
        .map_err(|_| SkipReason::Unreadable)?;

    Ok(PreparedImage {
        bytes: png.into_inner(),
        format: StoredFormat::Png,
        width: sized.width(),
        height: sized.height(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{DynamicImage, RgbaImage};

    fn encoded(width: u32, height: u32, format: ImageFormat) -> Vec<u8> {
        let image = DynamicImage::ImageRgba8(RgbaImage::new(width, height));
        let mut bytes = Cursor::new(Vec::new());
        image.write_to(&mut bytes, format).expect("encodable");
        bytes.into_inner()
    }

    #[test]
    fn keeps_a_png_that_fits_byte_for_byte() {
        let png = encoded(8, 4, ImageFormat::Png);

        let prepared = prepare_raster_image(png.clone()).expect("prepared");

        assert_eq!(
            prepared,
            PreparedImage {
                bytes: png,
                format: StoredFormat::Png,
                width: 8,
                height: 4
            }
        );
    }

    #[test]
    fn converts_a_format_figma_cannot_take_to_png() {
        let bmp = encoded(8, 4, ImageFormat::Bmp);

        let prepared = prepare_raster_image(bmp).expect("prepared");

        assert_eq!(prepared.format, StoredFormat::Png);
        assert_eq!((prepared.width, prepared.height), (8, 4));
        assert_eq!(
            image::guess_format(&prepared.bytes).expect("recognised"),
            ImageFormat::Png
        );
    }

    #[test]
    fn shrinks_an_image_whose_longer_side_exceeds_the_limit() {
        let wide = encoded(MAX_SIDE * 2, 2, ImageFormat::Png);

        let prepared = prepare_raster_image(wide).expect("prepared");

        assert_eq!((prepared.width, prepared.height), (MAX_SIDE, 1));
    }

    #[test]
    fn skips_bytes_that_are_not_an_image() {
        assert_eq!(
            prepare_raster_image(b"plain text".to_vec()),
            Err(SkipReason::UnsupportedFormat)
        );
    }

    #[test]
    fn skips_an_image_that_is_cut_off() {
        let mut png = encoded(8, 4, ImageFormat::Png);
        png.truncate(20);

        assert_eq!(prepare_raster_image(png), Err(SkipReason::Unreadable));
    }
}
