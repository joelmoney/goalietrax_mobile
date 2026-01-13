import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Switch, Platform, SafeAreaView, Modal, TextInput, Linking, Animated, Pressable, Image, ActionSheetIOS, KeyboardAvoidingView } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { User, Mail, LogOut, Shield, ChevronRight, Lock, FileText, Coffee, MessageSquare, Camera, KeyRound, BarChart3 } from 'lucide-react-native';
import { router } from 'expo-router';
import { useState, useEffect, useRef } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { getInfoAsync, copyAsync, documentDirectory } from 'expo-file-system/legacy';
import { supabase } from '@/lib/supabase';

const APP_VERSION = '1.2.4';

const CHANGELOG = [
  {
    version: '1.2.4',
    date: 'December 1, 2025',
    changes: [
      'Fixed white space appearing above navigation bar on Stats page',
      'Improved mobile layout for better visual consistency across all tabs',
    ],
  },
  {
    version: '1.2.3',
    date: 'December 1, 2025',
    changes: [
      'Fixed post-login navigation error',
      'Users now properly redirect to home screen after signing in or signing up',
      'Updated GoalieTrax branding for consistency across all screens',
    ],
  },
  {
    version: '1.2.2',
    date: 'November 25, 2025',
    changes: [
      'Fixed TypeScript error where drill.shots could be undefined',
      'Removed unused imports for cleaner code',
      'Code quality improvements and linting fixes',
      'Verified all database tables and security policies',
    ],
  },
  {
    version: '1.2.1',
    date: 'November 21, 2025',
    changes: [
      'Standardized header heights across all screens to 69px',
      'Updated Track and Admin page headers to match Stats styling',
      'Fixed inconsistent header sizes between tab screens',
    ],
  },
  {
    version: '1.2.0',
    date: 'November 21, 2025',
    changes: [
      'Added splash screen that displays when launching the app',
      'Added export functionality to main Stats page',
      'Export button now available on all stats screens',
      'Created splash screen guide for easy customization',
      'Fixed blob.arrayBuffer error on mobile',
      'Improved image handling for profile avatars',
    ],
  },
  {
    version: '1.1.2',
    date: 'November 20, 2025',
    changes: [
      'Added Change Email functionality with email confirmation',
      'Added Change Password functionality with validation',
      'Updated Stats page to match Home screen format',
      'Fixed duplicate settings entries in Profile',
      'Fixed Change Email modal input sizing',
      'Improved profile section organization',
    ],
  },
  {
    version: '1.1.1',
    date: 'November 20, 2025',
    changes: [
      'Reorganized Shot Tracker layout with period selector above stats',
      'Added period-filtered stats display',
      'Added overall stats card to Game Stats tab',
      'Fixed shot count calculations to include misses',
      'Updated header padding for better spacing',
    ],
  },
  {
    version: '1.0.0',
    date: 'November 20, 2025',
    changes: [
      'Initial release',
      'Track game and practice sessions',
      'Record shots with location tracking',
      'View detailed statistics and analytics',
      'Biometric authentication support',
      'Save percentage by period charts',
      'Shot breakdown visualization',
    ],
  },
];

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const {
    isBiometricSupported,
    isBiometricEnabled,
    biometricType,
    enableBiometric,
    disableBiometric,
  } = useBiometricAuth();
  const [changelogVisible, setChangelogVisible] = useState(false);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const slideAnimFeedback = useRef(new Animated.Value(1000)).current;
  const fadeAnimFeedback = useRef(new Animated.Value(0)).current;
  const slideAnimChangelog = useRef(new Animated.Value(1000)).current;
  const fadeAnimChangelog = useRef(new Animated.Value(0)).current;
  const slideAnimChangeEmail = useRef(new Animated.Value(1000)).current;
  const fadeAnimChangeEmail = useRef(new Animated.Value(0)).current;
  const slideAnimChangePassword = useRef(new Animated.Value(1000)).current;
  const fadeAnimChangePassword = useRef(new Animated.Value(0)).current;
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [changeEmailVisible, setChangeEmailVisible] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [changePasswordVisible, setChangePasswordVisible] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [changeNameVisible, setChangeNameVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  const [goalieName, setGoalieName] = useState('');
  const slideAnimChangeName = useRef(new Animated.Value(1000)).current;
  const fadeAnimChangeName = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (feedbackVisible) {
      Animated.parallel([
        Animated.spring(slideAnimFeedback, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimFeedback, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimFeedback, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimFeedback, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [feedbackVisible]);

  useEffect(() => {
    if (changelogVisible) {
      Animated.parallel([
        Animated.spring(slideAnimChangelog, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimChangelog, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimChangelog, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimChangelog, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [changelogVisible]);

  useEffect(() => {
    if (changeEmailVisible) {
      Animated.parallel([
        Animated.spring(slideAnimChangeEmail, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimChangeEmail, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimChangeEmail, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimChangeEmail, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [changeEmailVisible]);

  useEffect(() => {
    if (changePasswordVisible) {
      Animated.parallel([
        Animated.spring(slideAnimChangePassword, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimChangePassword, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimChangePassword, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimChangePassword, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [changePasswordVisible]);

  useEffect(() => {
    if (changeNameVisible) {
      Animated.parallel([
        Animated.spring(slideAnimChangeName, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(fadeAnimChangeName, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnimChangeName, {
          toValue: 1000,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnimChangeName, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        })
      ]).start();
    }
  }, [changeNameVisible]);

  useEffect(() => {
    loadUserProfile();
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_profiles')
      .select('super_admin, full_name, goalie_name')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setIsSuperAdmin(data.super_admin || false);
      setFullName(data.full_name || '');
      setGoalieName(data.goalie_name || '');
    }

    if (Platform.OS !== 'web') {
      const avatarPath = `${documentDirectory}avatar-${user.id}.jpg`;
      const fileInfo = await getInfoAsync(avatarPath);
      if (fileInfo.exists) {
        setAvatarUrl(avatarPath);
      }
    }
  };

  const pickImage = async (useCamera: boolean) => {
    try {
      let result;

      if (useCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission Required', 'Camera permission is required to take photos.');
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.5,
        });
      } else {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert('Permission Required', 'Photo library permission is required to select photos.');
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.5,
        });
      }

      if (!result.canceled && result.assets[0]) {
        await uploadAvatar(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const uploadAvatar = async (uri: string) => {
    try {
      setUploading(true);

      if (Platform.OS !== 'web') {
        const avatarPath = `${documentDirectory}avatar-${user?.id}.jpg`;

        await copyAsync({
          from: uri,
          to: avatarPath,
        });

        setAvatarUrl(avatarPath);
      } else {
        setAvatarUrl(uri);
      }

      Alert.alert('Success', 'Avatar updated successfully');
    } catch (error) {
      console.error('Avatar save error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to save avatar';
      Alert.alert('Error', errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarPress = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: ['Cancel', 'Take Photo', 'Choose from Library'],
          cancelButtonIndex: 0,
        },
        (buttonIndex) => {
          if (buttonIndex === 1) {
            pickImage(true);
          } else if (buttonIndex === 2) {
            pickImage(false);
          }
        }
      );
    } else {
      Alert.alert(
        'Change Avatar',
        'Choose an option',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Take Photo', onPress: () => pickImage(true) },
          { text: 'Choose from Library', onPress: () => pickImage(false) },
        ]
      );
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail.trim()) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail });

      if (error) throw error;

      Alert.alert('Success', 'Check your new email to confirm the change');
      setChangeEmailVisible(false);
      setNewEmail('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update email');
    }
  };

  const handleChangePassword = async () => {
    if (!newPassword.trim() || !confirmPassword.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) throw error;

      Alert.alert('Success', 'Password updated successfully');
      setChangePasswordVisible(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update password');
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={styles.logo}>
              <Text style={styles.logoBold}>Goalie</Text>
              <Text style={styles.logoRegular}>Trax</Text>
            </View>
          </View>
          <ScrollView
            style={styles.scrollView}
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}>

            <View style={styles.emptyContainer}>
              <View style={styles.emptyState}>
                <User size={48} color="#8E8E93" strokeWidth={2} />
                <Text style={styles.emptyText}>Not signed in</Text>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => router.push('/(auth)/sign-in')}
                  activeOpacity={0.6}>
                  <Text style={styles.primaryButtonText}>Sign In</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.logo}>
            <Text style={styles.logoBold}>Goalie</Text>
            <Text style={styles.logoRegular}>Trax</Text>
            <Text style={styles.logoSection}> / Profile</Text>
          </View>
        </View>
        <ScrollView
          style={styles.scrollView}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}>

          <View style={styles.profileSection}>
            <View style={styles.profileCard}>
              <TouchableOpacity
                style={styles.avatarContainer}
                onPress={handleAvatarPress}
                activeOpacity={0.7}
                disabled={uploading}>
                {avatarUrl ? (
                  <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
                ) : (
                  <User size={64} color="#0041CD" strokeWidth={2} />
                )}
                <View style={styles.cameraIconBadge}>
                  <Camera size={16} color="#FFFFFF" strokeWidth={2} />
                </View>
              </TouchableOpacity>
              <Text style={styles.profileName}>{fullName || user.email?.split('@')[0] || 'Goalie'}</Text>
              {goalieName && (
                <Text style={styles.profileGoalieNameContainer}>
                  <Text style={styles.profileGoalieName}>{goalieName}</Text>
                  <Text style={styles.profileGoalieLabel}> (goalie)</Text>
                </Text>
              )}
              <View style={styles.emailRow}>
                <Mail size={14} color="#8E8E93" strokeWidth={2} />
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
            </View>
          </View>

          {isSuperAdmin && (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>ADMIN</Text>
              <TouchableOpacity
                style={styles.listItem}
                onPress={() => router.push('/(tabs)/admin')}
                activeOpacity={0.6}>
                <View style={styles.listRowLeft}>
                  <BarChart3 size={22} color="#FF9500" strokeWidth={2} />
                  <Text style={styles.listRowLabel}>Admin Dashboard</Text>
                </View>
                <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>ACCOUNT</Text>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => setChangeNameVisible(true)}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <User size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Change Name</Text>
              </View>
              <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => setChangeEmailVisible(true)}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <Mail size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Change Email</Text>
              </View>
              <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => setChangePasswordVisible(true)}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <KeyRound size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Change Password</Text>
              </View>
              <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          {Platform.OS !== 'web' && isBiometricSupported && (
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>SECURITY</Text>
              <View style={styles.listItem}>
                <View style={styles.listRowLeft}>
                  <Shield size={22} color="#0041CD" strokeWidth={2} />
                  <Text style={styles.listRowLabel}>{biometricType}</Text>
                </View>
                <Switch
                  value={isBiometricEnabled}
                  onValueChange={(value) => {
                    if (value) {
                      enableBiometric();
                    } else {
                      disableBiometric();
                    }
                  }}
                  trackColor={{ false: '#D1D1D6', true: '#34C759' }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor="#D1D1D6"
                />
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>SESSION</Text>
            <TouchableOpacity
              style={styles.listItem}
              onPress={handleSignOut}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <LogOut size={22} color="#FF3B30" strokeWidth={2} />
                <Text style={[styles.listRowLabel, styles.dangerText]}>Sign Out</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>SUPPORT</Text>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => Linking.openURL('https://buymeacoffee.com/joelfisher')}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <Coffee size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Buy Me a Coffee</Text>
              </View>
              <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionHeader}>ABOUT</Text>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => setFeedbackVisible(true)}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <MessageSquare size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Share Feedback</Text>
              </View>
              <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.listItem}
              onPress={() => setChangelogVisible(true)}
              activeOpacity={0.6}>
              <View style={styles.listRowLeft}>
                <FileText size={22} color="#0041CD" strokeWidth={2} />
                <Text style={styles.listRowLabel}>Changelog</Text>
              </View>
              <View style={styles.listRowRight}>
                <Text style={styles.versionText}>v{APP_VERSION}</Text>
                <ChevronRight size={20} color="#C7C7CC" strokeWidth={2} />
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <Modal
          visible={changelogVisible}
          transparent
          animationType="none"
          onRequestClose={() => setChangelogVisible(false)}>
          <View style={styles.modalOverlayContainer}>
            <Pressable
              style={styles.modalOverlayPressable}
              onPress={() => setChangelogVisible(false)}>
              <Animated.View
                style={[
                  styles.modalBackdrop,
                  {
                    opacity: fadeAnimChangelog,
                  },
                ]}
              />
            </Pressable>
            <Animated.View
              style={[
                styles.slideUpModal,
                {
                  transform: [{ translateY: slideAnimChangelog }],
                },
              ]}>
              <SafeAreaView style={styles.slideUpModalSafeArea}>
                <View style={styles.slideUpModalContainer}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Changelog</Text>
                    <TouchableOpacity
                      onPress={() => setChangelogVisible(false)}
                      style={styles.closeButton}
                      activeOpacity={0.6}>
                      <Text style={styles.closeButtonText}>Done</Text>
                    </TouchableOpacity>
                  </View>
                  <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
                    {CHANGELOG.map((release, index) => (
                      <View key={index} style={styles.releaseSection}>
                        <View style={styles.releaseHeader}>
                          <Text style={styles.releaseVersion}>Version {release.version}</Text>
                          <Text style={styles.releaseDate}>{release.date}</Text>
                        </View>
                        <View style={styles.changesList}>
                          {release.changes.map((change, changeIndex) => (
                            <View key={changeIndex} style={styles.changeItem}>
                              <Text style={styles.changeBullet}>•</Text>
                              <Text style={styles.changeText}>{change}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </SafeAreaView>
            </Animated.View>
          </View>
        </Modal>

        <Modal
          visible={changeEmailVisible}
          transparent
          animationType="none"
          onRequestClose={() => {
            setChangeEmailVisible(false);
            setNewEmail('');
          }}>
          <View style={styles.modalOverlayContainer}>
            <Pressable
              style={styles.modalOverlayPressable}
              onPress={() => {
                setChangeEmailVisible(false);
                setNewEmail('');
              }}>
              <Animated.View
                style={[
                  styles.modalBackdrop,
                  {
                    opacity: fadeAnimChangeEmail,
                  },
                ]}
              />
            </Pressable>
            <Animated.View
              style={[
                styles.slideUpModal,
                {
                  transform: [{ translateY: slideAnimChangeEmail }],
                },
              ]}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={0}
              >
                <SafeAreaView style={styles.slideUpModalSafeArea}>
                <View style={styles.slideUpModalContainer}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Change Email</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setChangeEmailVisible(false);
                        setNewEmail('');
                      }}
                      style={styles.closeButton}
                      activeOpacity={0.6}>
                      <Text style={styles.closeButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.feedbackContent}>
                    <Text style={styles.feedbackLabel}>Enter your new email address. You will receive a confirmation email.</Text>
                    <TextInput
                      style={styles.emailInput}
                      placeholder="New email address"
                      placeholderTextColor="#8E8E93"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      value={newEmail}
                      onChangeText={setNewEmail}
                    />
                    <TouchableOpacity
                      style={[styles.sendButton, !newEmail.trim() && styles.sendButtonDisabled]}
                      onPress={handleChangeEmail}
                      disabled={!newEmail.trim()}
                      activeOpacity={0.6}>
                      <Text style={styles.sendButtonText}>Update Email</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </SafeAreaView>
              </KeyboardAvoidingView>
            </Animated.View>
          </View>
        </Modal>

        <Modal
          visible={changePasswordVisible}
          transparent
          animationType="none"
          onRequestClose={() => {
            setChangePasswordVisible(false);
            setNewPassword('');
            setConfirmPassword('');
          }}>
          <View style={styles.modalOverlayContainer}>
            <Pressable
              style={styles.modalOverlayPressable}
              onPress={() => {
                setChangePasswordVisible(false);
                setNewPassword('');
                setConfirmPassword('');
              }}>
              <Animated.View
                style={[
                  styles.modalBackdrop,
                  {
                    opacity: fadeAnimChangePassword,
                  },
                ]}
              />
            </Pressable>
            <Animated.View
              style={[
                styles.slideUpModal,
                {
                  transform: [{ translateY: slideAnimChangePassword }],
                },
              ]}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={0}
              >
                <SafeAreaView style={styles.slideUpModalSafeArea}>
                <View style={styles.slideUpModalContainer}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Change Password</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setChangePasswordVisible(false);
                        setNewPassword('');
                        setConfirmPassword('');
                      }}
                      style={styles.closeButton}
                      activeOpacity={0.6}>
                      <Text style={styles.closeButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.feedbackContent}>
                    <Text style={styles.feedbackLabel}>Enter your new password (minimum 6 characters)</Text>
                    <TextInput
                      style={[styles.feedbackInput, styles.passwordInput]}
                      placeholder="New password"
                      placeholderTextColor="#8E8E93"
                      secureTextEntry
                      value={newPassword}
                      onChangeText={setNewPassword}
                    />
                    <TextInput
                      style={[styles.feedbackInput, styles.passwordInput]}
                      placeholder="Confirm new password"
                      placeholderTextColor="#8E8E93"
                      secureTextEntry
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                    />
                    <TouchableOpacity
                      style={[styles.sendButton, (!newPassword.trim() || !confirmPassword.trim()) && styles.sendButtonDisabled]}
                      onPress={handleChangePassword}
                      disabled={!newPassword.trim() || !confirmPassword.trim()}
                      activeOpacity={0.6}>
                      <Text style={styles.sendButtonText}>Update Password</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </SafeAreaView>
              </KeyboardAvoidingView>
            </Animated.View>
          </View>
        </Modal>

        <Modal
          visible={changeNameVisible}
          transparent
          animationType="none"
          onRequestClose={() => {
            setChangeNameVisible(false);
            setFullName('');
            setGoalieName('');
            loadUserProfile();
          }}>
          <View style={styles.modalOverlayContainer}>
            <Pressable
              style={styles.modalOverlayPressable}
              onPress={() => {
                setChangeNameVisible(false);
                setFullName('');
                setGoalieName('');
                loadUserProfile();
              }}>
              <Animated.View
                style={[
                  styles.modalBackdrop,
                  {
                    opacity: fadeAnimChangeName,
                  },
                ]}
              />
            </Pressable>
            <Animated.View
              style={[
                styles.slideUpModal,
                {
                  transform: [{ translateY: slideAnimChangeName }],
                },
              ]}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
                keyboardVerticalOffset={0}
              >
                <SafeAreaView style={styles.slideUpModalSafeArea}>
                <View style={styles.slideUpModalContainer}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Change Name</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setChangeNameVisible(false);
                        setFullName('');
                        setGoalieName('');
                        loadUserProfile();
                      }}
                      style={styles.closeButton}
                      activeOpacity={0.6}>
                      <Text style={styles.closeButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.feedbackContent}>
                    <Text style={styles.feedbackLabel}>Full Name</Text>
                    <TextInput
                      style={[styles.feedbackInput, styles.passwordInput]}
                      placeholder="Enter your full name"
                      placeholderTextColor="#8E8E93"
                      value={fullName}
                      onChangeText={setFullName}
                    />
                    <Text style={styles.feedbackLabel}>Goalie Name</Text>
                    <TextInput
                      style={[styles.feedbackInput, styles.passwordInput]}
                      placeholder="Enter your goalie name"
                      placeholderTextColor="#8E8E93"
                      value={goalieName}
                      onChangeText={setGoalieName}
                    />
                    <TouchableOpacity
                      style={[styles.sendButton, !fullName.trim() && styles.sendButtonDisabled]}
                      onPress={async () => {
                        if (!fullName.trim()) return;

                        try {
                          const { error } = await supabase
                            .from('user_profiles')
                            .update({
                              full_name: fullName.trim(),
                              goalie_name: goalieName.trim() || null,
                            })
                            .eq('user_id', user?.id);

                          if (error) throw error;

                          Alert.alert('Success', 'Your name has been updated successfully');
                          setChangeNameVisible(false);
                          setFullName('');
                          setGoalieName('');
                          loadUserProfile();
                        } catch (error: any) {
                          Alert.alert('Error', error.message || 'Failed to update name');
                        }
                      }}
                      disabled={!fullName.trim()}
                      activeOpacity={0.6}>
                      <Text style={styles.sendButtonText}>Update Name</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </SafeAreaView>
              </KeyboardAvoidingView>
            </Animated.View>
          </View>
        </Modal>

        <Modal
          visible={feedbackVisible}
          transparent
          animationType="none"
          onRequestClose={() => {
            setFeedbackVisible(false);
            setFeedbackMessage('');
          }}>
          <View style={styles.modalOverlayContainer}>
            <Pressable
              style={styles.modalOverlayPressable}
              onPress={() => {
                setFeedbackVisible(false);
                setFeedbackMessage('');
              }}>
              <Animated.View
                style={[
                  styles.modalBackdrop,
                  {
                    opacity: fadeAnimFeedback,
                  },
                ]}
              />
            </Pressable>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={{ flex: 1 }}
            >
              <Animated.View
                style={[
                  styles.slideUpModal,
                  {
                    transform: [{ translateY: slideAnimFeedback }],
                  },
                ]}>
                <SafeAreaView style={styles.slideUpModalSafeArea}>
                <View style={styles.slideUpModalContainer}>
                  <View style={styles.modalHeader}>
                    <Text style={styles.modalTitle}>Share Feedback</Text>
                    <TouchableOpacity
                      onPress={() => {
                        setFeedbackVisible(false);
                        setFeedbackMessage('');
                      }}
                      style={styles.closeButton}
                      activeOpacity={0.6}>
                      <Text style={styles.closeButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.feedbackContent}>
                    <Text style={styles.feedbackLabel}>Your feedback helps make GoalieTrax better!</Text>
                    <TextInput
                      style={styles.feedbackInput}
                      placeholder="Enter your feedback here..."
                      placeholderTextColor="#8E8E93"
                      multiline
                      textAlignVertical="top"
                      value={feedbackMessage}
                      onChangeText={setFeedbackMessage}
                    />
                    <TouchableOpacity
                      style={[styles.sendButton, !feedbackMessage.trim() && styles.sendButtonDisabled]}
                      onPress={() => {
                        if (feedbackMessage.trim()) {
                          const subject = 'In-App Feedback';
                          const body = `Feedback from: ${user?.email || 'Unknown user'}\n\n${feedbackMessage}`;
                          const mailtoUrl = `mailto:joelfisher@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                          Linking.openURL(mailtoUrl);
                          setFeedbackVisible(false);
                          setFeedbackMessage('');
                        }
                      }}
                      disabled={!feedbackMessage.trim()}
                      activeOpacity={0.6}>
                      <Text style={styles.sendButtonText}>Send Feedback</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </SafeAreaView>
            </Animated.View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    height: 69,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 0.5,
    borderBottomColor: '#E5E7EB',
  },
  logo: {
    flexDirection: 'row',
  },
  logoBold: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    letterSpacing: -0.5,
  },
  logoRegular: {
    fontSize: 30,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    letterSpacing: -0.5,
  },
  logoSection: {
    fontSize: 30,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    letterSpacing: -0.5,
  },
  largeTitle: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  largeTitleText: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    letterSpacing: 0.4,
  },
  profileSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 24,
    alignItems: 'center',
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E5F1FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileName: {
    fontSize: 30,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    marginBottom: 6,
  },
  profileGoalieNameContainer: {
    marginBottom: 6,
  },
  profileGoalieName: {
    fontSize: 16,
    fontFamily: 'Roboto-Bold',
    color: '#0041CD',
  },
  profileGoalieLabel: {
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  profileEmail: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontFamily: 'Roboto-Medium',
    color: '#8E8E93',
    letterSpacing: -0.08,
    paddingHorizontal: 20,
    paddingBottom: 8,
  },
  listGroup: {
    marginHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    overflow: 'hidden',
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  listRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  listRowLabel: {
    fontSize: 17,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
  },
  dangerText: {
    color: '#FF3B30',
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 32,
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 48,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#000000',
    marginTop: 12,
    marginBottom: 24,
  },
  primaryButton: {
    backgroundColor: '#0041CD',
    borderRadius: 10,
    height: 50,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#FFFFFF',
    letterSpacing: -0.41,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#E5E5EA',
    marginLeft: 50,
  },
  listRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  versionText: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  footer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 13,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  modalSafeArea: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
  },
  closeButton: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  closeButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#0041CD',
  },
  modalContent: {
    flex: 1,
  },
  releaseSection: {
    backgroundColor: '#FFFFFF',
    marginTop: 16,
    marginHorizontal: 20,
    borderRadius: 10,
    padding: 16,
  },
  releaseHeader: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5EA',
  },
  releaseVersion: {
    fontSize: 20,
    fontFamily: 'Roboto-Bold',
    color: '#000000',
    marginBottom: 4,
  },
  releaseDate: {
    fontSize: 14,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
  },
  changesList: {
    gap: 8,
  },
  changeItem: {
    flexDirection: 'row',
    gap: 8,
  },
  changeBullet: {
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#0041CD',
    marginTop: 2,
  },
  changeText: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    lineHeight: 22,
  },
  feedbackContent: {
    flex: 1,
    padding: 20,
  },
  feedbackLabel: {
    fontSize: 15,
    fontFamily: 'Roboto-Regular',
    color: '#8E8E93',
    marginBottom: 16,
  },
  feedbackInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    padding: 16,
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    minHeight: 200,
    marginBottom: 20,
  },
  sendButton: {
    backgroundColor: '#0041CD',
    borderRadius: 10,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#C7C7CC',
  },
  sendButtonText: {
    fontSize: 17,
    fontFamily: 'Roboto-Medium',
    color: '#FFFFFF',
  },
  modalOverlayContainer: {
    flex: 1,
  },
  modalOverlayPressable: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  slideUpModal: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '80%',
    backgroundColor: '#F2F2F7',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  slideUpModalSafeArea: {
    flex: 1,
  },
  slideUpModalContainer: {
    flex: 1,
  },
  avatarImage: {
    width: 128,
    height: 128,
    borderRadius: 64,
  },
  cameraIconBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#0041CD',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  passwordInput: {
    minHeight: 50,
  },
  emailInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    padding: 16,
    fontSize: 16,
    fontFamily: 'Roboto-Regular',
    color: '#000000',
    minHeight: 50,
    marginBottom: 20,
  },
});
