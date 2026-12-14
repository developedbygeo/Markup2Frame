const TABLET_MIN_WIDTH: u32 = 768;
const DESKTOP_MIN_WIDTH: u32 = 1024;

pub fn viewport_name(width: u32) -> String {
    let device = if width < TABLET_MIN_WIDTH {
        "Mobile"
    } else if width < DESKTOP_MIN_WIDTH {
        "Tablet"
    } else {
        "Desktop"
    };
    format!("{device} – {width}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_a_viewport_after_the_device_it_stands_for() {
        assert_eq!(viewport_name(390), "Mobile – 390");
        assert_eq!(viewport_name(767), "Mobile – 767");
        assert_eq!(viewport_name(768), "Tablet – 768");
        assert_eq!(viewport_name(1024), "Desktop – 1024");
        assert_eq!(viewport_name(1440), "Desktop – 1440");
    }
}
