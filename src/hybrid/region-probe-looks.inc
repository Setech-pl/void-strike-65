; VS65-166: the probe's one look (key REGION_LOOK_KEY | 0), in the kernel's
; install order - the left glyph's eight rows, then the right glyph's. A hollow
; diamond in colour 3 (%11) on a colour-1 (%01) frame: unlike any stock look,
; so a test can tell where the install copied from.
        .byte %00000011, %00001111, %00111101, %11110101, %11110101, %00111101, %00001111, %00000011
        .byte %11000000, %11110000, %01111100, %01011111, %01011111, %01111100, %11110000, %11000000
