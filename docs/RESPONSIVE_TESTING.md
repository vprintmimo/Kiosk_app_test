# Responsive Testing Guide

This guide helps you test the VPrint Kiosk app across different screen sizes and orientations.

## Quick Start

1. **Development Mode**: The app includes a `ResponsiveTester` component that appears as a floating button in the bottom-right corner (development mode only).

2. **Browser DevTools**: Press `F12` → Toggle Device Toolbar (`Ctrl+Shift+M` / `Cmd+Shift+M`)

3. **Test Presets**: Use the ResponsiveTester panel to see recommended screen sizes

## Supported Screen Sizes

### Mobile Devices
- **Small Mobile**: 375×667 (iPhone SE)
- **Medium Mobile**: 390×844 (iPhone 12/13)
- **Large Mobile**: 428×926 (iPhone 14 Pro Max)

### Tablets
- **Portrait**: 768×1024 (iPad)
- **Landscape**: 1024×768 (iPad Landscape)

### Desktop
- **Small Desktop**: 1280×720 (HD)
- **Medium Desktop**: 1920×1080 (Full HD)
- **Large Desktop**: 2560×1440 (2K)

### Kiosk Displays
- **Portrait Kiosk**: 1080×1920 (Common portrait kiosk)
- **Landscape Kiosk**: 1920×1080 (Common landscape kiosk)

## Tailwind Breakpoints

The app uses the following Tailwind CSS breakpoints:

- **sm**: 640px (small tablets)
- **md**: 768px (tablets)
- **lg**: 1024px (desktops)
- **xl**: 1280px (large desktops)
- **2xl**: 1536px (extra large desktops)

## Testing Checklist

### Mobile (Portrait)
- [ ] Token input screen displays correctly
- [ ] Number pad is visible and functional
- [ ] Print status screen fits without horizontal scroll
- [ ] Document preview is readable
- [ ] Buttons are large enough for touch
- [ ] Text is readable without zooming

### Tablet (Portrait/Landscape)
- [ ] Layout adapts to wider screen
- [ ] Two-column layout works in landscape
- [ ] Document preview scales appropriately
- [ ] Settings panel is accessible

### Desktop
- [ ] Full layout displays correctly
- [ ] No horizontal scrolling
- [ ] All interactive elements are accessible
- [ ] Animations work smoothly

### Kiosk Displays
- [ ] Portrait orientation works
- [ ] Landscape orientation works
- [ ] Touch targets are appropriate
- [ ] Text is readable from standing distance
- [ ] No keyboard popup (Capacitor app)

## Testing Tools

### Browser DevTools
1. Open Chrome/Edge DevTools (`F12`)
2. Click Device Toolbar icon (`Ctrl+Shift+M`)
3. Select device preset or enter custom dimensions
4. Test touch events with device emulation

### ResponsiveTester Component
- Shows current viewport dimensions
- Displays active breakpoint
- Provides quick preset buttons
- Only visible in development mode

### Manual Testing
```bash
# Start development server
npm run dev

# Test in browser at different window sizes
# Use browser zoom to simulate different DPIs
```

## Common Issues & Solutions

### Issue: Horizontal Scroll
**Solution**: Check for fixed widths, ensure containers use `max-w-full` or `w-full`

### Issue: Text Too Small
**Solution**: Use responsive text sizes: `text-sm md:text-base lg:text-lg`

### Issue: Buttons Too Small
**Solution**: Ensure touch targets are at least 44×44px, use `min-h-[44px]`

### Issue: Layout Breaks
**Solution**: Check grid/flex breakpoints, ensure proper `md:` and `lg:` prefixes

### Issue: Keyboard Pops Up (Capacitor)
**Solution**: Verify `KeyboardPlugin` is registered and `MainActivity` settings are correct

## Viewport Configuration

The app uses the following viewport meta tag:
```html
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
```

This prevents:
- Zooming (important for kiosk mode)
- Layout shifts
- Unexpected scaling

## Capacitor App Testing

For Android/iOS builds:

1. **Build the app**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File "scripts\build-capacitor.ps1"
   ```

2. **Install on device**:
   ```bash
   cd android
   ./gradlew installDebug
   ```

3. **Test on different devices**:
   - Physical devices with different screen sizes
   - Android Emulator with different configurations
   - Test both portrait and landscape orientations

## Performance Testing

Test loading times at different screen sizes:
- Small screens may have different performance characteristics
- Large screens may render more content
- Check document preview loading on different sizes

## Accessibility Testing

- Test with screen readers at different sizes
- Verify touch targets meet accessibility guidelines (44×44px minimum)
- Check color contrast ratios
- Test keyboard navigation (if applicable)

## Reporting Issues

When reporting responsive issues, include:
1. Screen size (width × height)
2. Device/browser
3. Orientation (portrait/landscape)
4. Screenshot
5. Steps to reproduce



