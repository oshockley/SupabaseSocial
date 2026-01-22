import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function OnboardingScreen({ session }) {
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  
  // Step 1: Basic Info
  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  
  // Step 3: Interests
  const [availableInterests, setAvailableInterests] = useState([]);
  const [selectedInterests, setSelectedInterests] = useState([]);

  useEffect(() => {
    loadProfile();
    loadInterests();
  }, []);

  const loadProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('social_profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      
      if (data) {
        setFullName(data.full_name || '');
        setBio(data.bio || '');
        setStep(data.onboarding_step || 1);
      }
    } catch (error) {
      console.log('Error loading profile:', error.message);
    }
  };

  const loadInterests = async () => {
    try {
      const { data, error } = await supabase
        .from('social_interests')
        .select('*')
        .order('name');

      if (error) throw error;
      setAvailableInterests(data || []);
    } catch (error) {
      console.log('Error loading interests:', error.message);
    }
  };

  const handleStep1 = async () => {
    if (!fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase
        .from('social_profiles')
        .update({
          full_name: fullName,
          bio: bio,
          onboarding_step: 2,
        })
        .eq('id', session.user.id);

      if (error) throw error;
      setStep(2);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async () => {
    // Skip photo for now, go to interests
    setLoading(true);
    try {
      const { error } = await supabase
        .from('social_profiles')
        .update({
          onboarding_step: 3,
        })
        .eq('id', session.user.id);

      if (error) throw error;
      setStep(3);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleInterest = (interest) => {
    if (selectedInterests.find(i => i.id === interest.id)) {
      setSelectedInterests(selectedInterests.filter(i => i.id !== interest.id));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const handleStep3 = async () => {
    if (selectedInterests.length === 0) {
      Alert.alert('Error', 'Please select at least one interest');
      return;
    }

    setLoading(true);
    try {
      // Save interests
      for (const interest of selectedInterests) {
        await supabase
          .from('social_user_interests')
          .insert({
            user_id: session.user.id,
            interest_id: interest.id,
          });
      }

      // Mark onboarding complete
      const { error } = await supabase
        .from('social_profiles')
        .update({
          onboarding_completed: true,
          onboarding_step: 4,
        })
        .eq('id', session.user.id);

      if (error) throw error;
      Alert.alert('Success', 'Profile completed! 🎉');
      // In real app, navigate to home screen here
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Basic Info
  if (step === 1) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.stepText}>Step 1 of 3</Text>
          <Text style={styles.title}>Tell us about yourself</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            value={fullName}
            onChangeText={setFullName}
          />
          
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Bio (optional)"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={4}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleStep1}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Saving...' : 'Next'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // Step 2: Profile Picture (Skip for now)
  if (step === 2) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.stepText}>Step 2 of 3</Text>
          <Text style={styles.title}>Add a profile picture</Text>
          <Text style={styles.subtitle}>We'll add this feature next!</Text>
          
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleStep2}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Loading...' : 'Skip for now'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Step 3: Select Interests
  if (step === 3) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.stepText}>Step 3 of 3</Text>
          <Text style={styles.title}>What are you interested in?</Text>
          <Text style={styles.subtitle}>Select at least one</Text>
          
          <View style={styles.interestsGrid}>
            {availableInterests.map((interest) => {
              const isSelected = selectedInterests.find(i => i.id === interest.id);
              return (
                <TouchableOpacity
                  key={interest.id}
                  style={[
                    styles.interestChip,
                    isSelected && styles.interestChipSelected
                  ]}
                  onPress={() => toggleInterest(interest)}
                >
                  <Text style={[
                    styles.interestText,
                    isSelected && styles.interestTextSelected
                  ]}>
                    {interest.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleStep3}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Completing...' : 'Complete Profile'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#3b82f6" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 20,
    paddingTop: 60,
  },
  stepText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
  },
  input: {
    backgroundColor: '#f3f4f6',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: '#3b82f6',
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  interestChip: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  interestChipSelected: {
    backgroundColor: '#dbeafe',
    borderColor: '#3b82f6',
  },
  interestText: {
    fontSize: 14,
    color: '#666',
  },
  interestTextSelected: {
    color: '#3b82f6',
    fontWeight: 'bold',
  },
});