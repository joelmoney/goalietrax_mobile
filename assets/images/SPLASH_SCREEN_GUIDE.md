# Splash Screen Guide

## Current Setup

The app is configured to display a splash screen when launching. The configuration is in `app.config.js`:

```javascript
splash: {
  image: './assets/images/splash.png',
  resizeMode: 'contain',
  backgroundColor: '#FFFFFF',
}
```

## Replacing the Splash Screen

To replace the splash screen with your custom design:

1. **Create your splash screen image** with these specifications:
   - **Recommended size**: 1284 x 2778 pixels (iPhone 14 Pro Max resolution)
   - **Format**: PNG with transparency support
   - **Aspect ratio**: Design should work well in portrait orientation
   - **Safe area**: Keep important content in the center to avoid device notches

2. **Replace the file**:
   - Save your new splash screen as `splash.png`
   - Replace the existing file at: `assets/images/splash.png`

3. **Adjust settings** (optional):
   - In `app.config.js`, you can modify:
     - `resizeMode`: Use `'contain'` (maintains aspect ratio) or `'cover'` (fills screen)
     - `backgroundColor`: Change the background color behind the image

## Design Tips

- **Keep it simple**: The splash screen shows briefly during app launch
- **Center your logo**: Devices have different screen sizes and notches
- **Use transparency**: PNG transparency works well with the backgroundColor
- **Test on multiple devices**: Check how it looks on different screen sizes

## Optimal Dimensions for Different Devices

- **iOS**: 1284 x 2778 px (covers iPhone 14 Pro Max)
- **Android**: Same image works, but consider using 1440 x 3120 px for larger devices
- **Universal**: 1284 x 2778 px works well for both platforms

## After Replacing

After replacing the splash screen image:
1. Restart your Expo development server
2. For physical devices, rebuild the app to see changes
3. The splash screen will automatically show during app launch
