import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { Image } from 'expo-image';
import { supabase } from '../lib/supabase';
import EditProfileScreen from './EditProfileScreen';

export default function ProfileScreen({ session }) {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [interests, setInterests] = useState([]);
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    loadProfile();
    loadInterests();

    // Subscribe to real-time profile updates
    const subscription = supabase
      .channel('profile_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'social_profiles',
          filter: `id=eq.${session.user.id}`,
        },
        (payload) => {
          console.log('Profile updated:', payload.new);
          setProfile(payload.new);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('social_profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      console.log('Profile loaded:', data);
      console.log('Avatar URL:', data.avatar_url);
      setProfile(data);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadInterests = async () => {
    try {
      const { data, error } = await supabase
        .from('social_user_interests')
        .select(`
          interest_id,
          social_interests (
            id,
            name,
            category
          )
        `)
        .eq('user_id', session.user.id);

      if (error) throw error;
      setInterests(data?.map(item => item.social_interests) || []);
    } catch (error) {
      console.log('Error loading interests:', error);
    }
  };

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) Alert.alert('Error', error.message);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text>Profile not found</Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            {profile.avatar_url ? (
              <Image 
                source={profile.avatar_url}
                style={{ width: 100, height: 100, borderRadius: 50 }}
                contentFit="cover"
                cachePolicy="none"
              />
            ) : (
              <Text style={styles.avatarText}>
                {profile.full_name?.charAt(0).toUpperCase() || profile.username.charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <Text style={styles.name}>{profile.full_name || profile.username}</Text>
          <Text style={styles.username}>@{profile.username}</Text>
          {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
        </View>

        {/* Profile Strength */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Profile Strength</Text>
          <View style={styles.strengthContainer}>
            <View style={styles.strengthBar}>
              <View
                style={[
                  styles.strengthFill,
                  { width: `${profile.profile_strength}%` }
                ]}
              />
            </View>
            <Text style={styles.strengthText}>{profile.profile_strength}%</Text>
          </View>
          <Text style={styles.strengthHint}>
            Complete your profile to increase your strength!
          </Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.post_count}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.follower_count}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{profile.following_count}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
        </View>

        {/* Interests */}
        {interests.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Interests</Text>
            <View style={styles.interestsContainer}>
              {interests.map((interest) => (
                <View key={interest.id} style={styles.interestChip}>
                  <Text style={styles.interestText}>{interest.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Social Links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Links</Text>
          {profile.website && (
            <Text style={styles.link}>🌐 {profile.website}</Text>
          )}
          {profile.instagram_handle && (
            <Text style={styles.link}>📷 @{profile.instagram_handle}</Text>
          )}
          {profile.twitter_handle && (
            <Text style={styles.link}>🐦 @{profile.twitter_handle}</Text>
          )}
          {!profile.website && !profile.instagram_handle && !profile.twitter_handle && (
            <Text style={styles.noData}>No links added yet</Text>
          )}
        </View>

        {/* Actions */}
        <TouchableOpacity 
          style={styles.editButton}
          onPress={() => setShowEditModal(true)}
        >
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutButtonText}>Sign Out</Text>
        </TouchableOpacity>

        <View style={styles.footer} />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <EditProfileScreen
          session={session}
          onClose={() => {
            setShowEditModal(false);
            loadProfile();
          }}
        />
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#f9fafb',
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#3b82f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    overflow: 'hidden',
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  username: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  bio: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 30,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  strengthBar: {
    flex: 1,
    height: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 5,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    backgroundColor: '#3b82f6',
  },
  strengthText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3b82f6',
    width: 45,
  },
  strengthHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  statsContainer: {
    flexDirection: 'row',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3b82f6',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  interestsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  interestChip: {
    backgroundColor: '#dbeafe',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
  },
  interestText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
  link: {
    fontSize: 14,
    color: '#3b82f6',
    marginBottom: 10,
  },
  noData: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
  },
  editButton: {
    margin: 20,
    marginBottom: 10,
    backgroundColor: '#3b82f6',
    padding: 15,
    borderRadius: 10,
  },
  editButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  signOutButton: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#ef4444',
    padding: 15,
    borderRadius: 10,
  },
  signOutButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    height: 40,
  },
});