# Changelog

All notable changes to this project will be documented in this file.

## [1.2.4] - 2025-12-01

### Fixed
- Fixed white space appearing above navigation bar on Stats page when viewed on mobile devices
- Adjusted SafeAreaView configuration to only apply safe area insets to the top

## [1.2.3] - 2025-12-01

### Changed
- Updated GoalieTrax branding to use consistent styling across all screens
- "Goalie" now displays in bold black, "Trax" in regular (thin) black
- Branding matches the header style used throughout the app

### Fixed
- Fixed post-login navigation error that showed "This screen doesn't exist"
- Users now properly redirect to home screen after signing in or signing up
- Corrected routing from `/(tabs)` to `/(tabs)/home` in authentication flow

## [1.2.2] - 2025-11-25

### Fixed
- Fixed TypeScript error where drill.shots could be undefined
- Removed unused imports (Platform, X icon)
- Fixed unescaped apostrophe in sign-in page
- Code quality improvements and linting fixes

### Changed
- Completed comprehensive code review
- Verified all database tables and RLS policies are properly configured
- All 11 tables confirmed working with appropriate security policies

## [1.2.1] - 2025-11-21

### Changed
- Standardized header heights across all screens to 69px for visual consistency
- Updated Track and Admin page headers to match Stats page styling

### Fixed
- Fixed inconsistent header sizes between different tab screens

## [1.2.0] - 2025-11-21

### Added
- Added splash screen that displays when launching the app
- Added export functionality to main Stats page with data export
- Export button now available on Game Stats, Drill Stats, Main Stats, and Admin Dashboard
- Created comprehensive splash screen guide for easy customization

### Changed
- Stats page now includes export icon in header when data is available
- Export modals use native action sheets on iOS and bottom sheets on Android

### Fixed
- Fixed blob.arrayBuffer error on mobile by improving image handling
- Profile avatar handling now works correctly on both native and web platforms

## [1.1.2] - 2025-11-20

### Added
- Added Change Email functionality with email confirmation
- Added Change Password functionality with validation

### Changed
- Reorganized Profile settings with cleaner section structure
- Updated Stats page to match Home screen format (Date, Opponent, Game name • Save % • Shots)

### Fixed
- Fixed duplicate Change Email and Change Password entries in Profile
- Fixed Change Email modal input sizing (reduced from multi-line to single-line)
- Improved profile section organization with SESSION section for Sign Out

## [1.1.1] - 2025-11-20

### Added
- Added overall stats card to the top of Game Stats tab
- Added period-filtered stats display on Shot Tracker tab

### Changed
- Reorganized Shot Tracker layout with period selector now above stats card
- Stats card on Shot Tracker now shows only the selected period's data
- Updated header padding to 20px for better spacing

### Fixed
- Fixed shot count calculations to properly include misses in total shots
- Fixed save percentage calculation to only use shots on goal (saves + goals)

## [1.1.0] - 2025-11-20

### Added
- Improved modal styling for both New Game and New Practice dialogs
- Added smooth fade animations for modal overlays
- New Practice modal now includes form fields (Practice Name and Location)
- Practice sessions are now created in the database before tracking begins
- Added keyboard-avoiding behavior for better mobile experience

### Changed
- Updated modal presentation with slide-up animation and fade-in overlay
- Improved visual consistency between New Game and New Practice modals
- Modal backgrounds now properly animate separately from modal content
- Practice modal now matches the form-based approach of the game modal

### Fixed
- Fixed overlay color sliding issue in New Practice modal
- Fixed modal animation timing for smoother user experience
- Improved modal dismissal behavior and state cleanup

## [1.0.0] - 2025-11-12

### Added
- Initial release with core functionality
- User authentication with Supabase
- Game tracking with shot recording
- Practice session tracking
- Statistics dashboard with charts
- Profile management
- Swipe-to-delete for games and practices
- Tab-based navigation
