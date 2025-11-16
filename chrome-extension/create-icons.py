#!/usr/bin/env python3
"""
Simple script to create placeholder icons for Chrome extension
Creates 16x16, 48x48, and 128x128 PNG icons
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_icon(size, filename):
    """Create a simple icon with printer symbol"""
    # Create image with blue background
    img = Image.new('RGB', (size, size), color='#3b82f6')
    draw = ImageDraw.Draw(img)
    
    # Draw a simple printer icon (white rectangle with details)
    margin = size // 8
    printer_width = size - (margin * 2)
    printer_height = int(printer_width * 0.7)
    
    # Printer body
    draw.rectangle(
        [margin, margin + printer_height // 3, 
         margin + printer_width, margin + printer_height + printer_height // 3],
        fill='white',
        outline='#1e3a8a',
        width=max(1, size // 32)
    )
    
    # Printer tray
    draw.rectangle(
        [margin, margin + printer_height + printer_height // 3, 
         margin + printer_width, margin + printer_height + printer_height // 3 + size // 16],
        fill='#e5e7eb',
        outline='#1e3a8a',
        width=max(1, size // 32)
    )
    
    # Paper coming out
    paper_height = size // 8
    draw.rectangle(
        [margin + printer_width // 3, margin + printer_height // 3 - paper_height, 
         margin + printer_width * 2 // 3, margin + printer_height // 3],
        fill='white',
        outline='#1e3a8a',
        width=max(1, size // 32)
    )
    
    # Save image
    img.save(filename, 'PNG')
    print(f"Created {filename} ({size}x{size})")

def main():
    # Create icons directory if it doesn't exist
    icons_dir = 'icons'
    if not os.path.exists(icons_dir):
        os.makedirs(icons_dir)
    
    # Create icons
    create_icon(16, os.path.join(icons_dir, 'icon16.png'))
    create_icon(48, os.path.join(icons_dir, 'icon48.png'))
    create_icon(128, os.path.join(icons_dir, 'icon128.png'))
    
    print("\n✅ All icons created successfully!")
    print("Icons are in the 'icons' folder")

if __name__ == '__main__':
    try:
        main()
    except ImportError:
        print("Error: PIL (Pillow) library not found!")
        print("Install it with: pip install Pillow")
        print("\nAlternative: Download icons from https://www.flaticon.com/")
        print("Search for 'printer icon' and download in 16x16, 48x48, 128x128 sizes")

