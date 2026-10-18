import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { getProfileErrorMessage } from '../utils/authErrors';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [profileLoading, setProfileLoading] = useState(false);

  // Fetch or safely repair/upsert profile for authenticated user
  const fetchProfile = useCallback(async (userId, authUser) => {
    if (!supabase || !userId) {
      setProfile(null);
      return null;
    }

    setProfileLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading user profile:', error.message);
        return null;
      }

      if (data) {
        setProfile(data);
        return data;
      }

      // Safe fallback self-healing if profile doesn't exist yet
      if (authUser) {
        const metadata = authUser.user_metadata || {};
        const rawUsername = metadata.username || authUser.email?.split('@')[0] || `user_${userId.slice(0, 8)}`;
        const cleanUsername = rawUsername.toLowerCase().replace(/[^a-z0-9_]/g, '_');
        const userFullName = metadata.full_name || metadata.name || cleanUsername;

        const defaultAvatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(userFullName)}&background=16a34a&color=fff`;

        const { data: createdProfile, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: userId,
            username: cleanUsername,
            full_name: userFullName,
            avatar_url: metadata.avatar_url || defaultAvatar,
          })
          .select()
          .single();

        if (!insertError && createdProfile) {
          setProfile(createdProfile);
          return createdProfile;
        } else if (insertError) {
          // If username collision occurred, retry with unique suffix
          const fallbackUsername = `${cleanUsername}_${Math.floor(1000 + Math.random() * 9000)}`;
          const { data: retryProfile } = await supabase
            .from('profiles')
            .insert({
              id: userId,
              username: fallbackUsername,
              full_name: userFullName,
              avatar_url: metadata.avatar_url || defaultAvatar,
            })
            .select()
            .single();

          if (retryProfile) {
            setProfile(retryProfile);
            return retryProfile;
          }
        }
      }

      return null;
    } catch (err) {
      console.error('Unexpected error fetching profile:', err);
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  // Initialize auth session and listen for state changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      return;
    }

    let isMounted = true;

    // 1. Initial session load
    supabase.auth.getSession().then(({ data: { session: initialSession }, error }) => {
      if (error) {
        console.error('Error fetching initial session:', error.message);
      }
      if (isMounted) {
        setSession(initialSession);
        setUser(initialSession?.user ?? null);
        if (initialSession?.user) {
          fetchProfile(initialSession.user.id, initialSession.user).finally(() => {
            if (isMounted) setLoading(false);
          });
        } else {
          setLoading(false);
        }
      }
    });

    // 2. Auth state listener (SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, PASSWORD_RECOVERY, USER_UPDATED)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, currentSession) => {
      if (!isMounted) return;

      setSession(currentSession);
      const currentUser = currentSession?.user ?? null;
      setUser(currentUser);

      if (currentUser) {
        await fetchProfile(currentUser.id, currentUser);
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Login with email and password
  const login = async (email, password) => {
    if (!supabase) {
      return { data: null, error: new Error('Supabase is not configured. Please set environment variables in .env.local.') };
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (!error && data?.user) {
      await fetchProfile(data.user.id, data.user);
    }
    return { data, error };
  };

  // Register a new user
  const register = async ({ email, password, fullName, username }) => {
    if (!supabase) {
      return { data: null, error: new Error('Supabase is not configured. Please set environment variables in .env.local.') };
    }

    const trimmedEmail = email.trim();
    const trimmedFullName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const emailRedirectTo = typeof window !== 'undefined'
      ? `${window.location.origin}/profile`
      : undefined;

    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        emailRedirectTo,
        data: {
          full_name: trimmedFullName,
          username: cleanUsername,
        },
      },
    });

    if (!error && data?.user) {
      // In Supabase, if email confirmation is enabled and the user already exists,
      // signUp returns an obfuscated user object with empty identities array.
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          data,
          error: {
            code: 'user_already_exists',
            message: 'An account with this email address already exists. Please sign in instead.',
          },
        };
      }
    }

    return { data, error };
  };

  // Logout
  const logout = async () => {
    if (!supabase) return { error: null };
    const { error } = await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
    return { error };
  };

  // Resend email confirmation
  const resendConfirmationEmail = async (email) => {
    if (!supabase) {
      return { data: null, error: new Error('Supabase is not configured.') };
    }
    const emailRedirectTo = typeof window !== 'undefined'
      ? `${window.location.origin}/profile`
      : undefined;

    return await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo,
      },
    });
  };

  // Send password reset email
  const resetPasswordForEmail = async (email) => {
    if (!supabase) {
      return { data: null, error: new Error('Supabase is not configured.') };
    }
    const redirectTo = `${window.location.origin}/reset-password`;
    return await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
  };

  // Update password for authenticated user (e.g., coming from reset link)
  const updatePassword = async (newPassword) => {
    if (!supabase) {
      return { data: null, error: new Error('Supabase is not configured.') };
    }
    return await supabase.auth.updateUser({
      password: newPassword,
    });
  };

  // Update profile fields (Strictly whitelisted: full_name, username, bio, city, avatar_url)
  const updateProfile = async ({ full_name, username, bio, city, avatar_url }) => {
    if (!supabase || !user) {
      return { data: null, error: new Error('User is not authenticated.') };
    }

    const payload = {};
    if (full_name !== undefined) {
      const trimmedName = full_name.trim();
      if (!trimmedName) {
        return { data: null, error: new Error('Display name cannot be empty.') };
      }
      payload.full_name = trimmedName;
    }

    if (username !== undefined) {
      const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '_');
      if (!cleanUsername || cleanUsername.length < 3) {
        return { data: null, error: new Error('Username must be at least 3 characters and contain only letters, numbers, and underscores.') };
      }
      if (cleanUsername.length > 30) {
        return { data: null, error: new Error('Username cannot exceed 30 characters.') };
      }
      payload.username = cleanUsername;
    }

    if (bio !== undefined) payload.bio = bio.trim().slice(0, 250);
    if (city !== undefined) payload.city = city.trim();
    if (avatar_url !== undefined) payload.avatar_url = avatar_url.trim();

    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id)
        .select()
        .single();

      if (error) {
        const errorMsg = getProfileErrorMessage(error);
        return { data: null, error: new Error(errorMsg) };
      }

      setProfile(data);
      return { data, error: null };
    } catch (err) {
      const errorMsg = getProfileErrorMessage(err);
      return { data: null, error: new Error(errorMsg) };
    }
  };

  // Upload avatar image to Supabase Storage
  const uploadAvatar = async (file) => {
    if (!supabase || !user) {
      return { data: null, error: new Error('User is not authenticated.') };
    }

    if (!file) {
      return { data: null, error: new Error('Please select an image file to upload.') };
    }

    // Validate MIME type
    const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
    if (!file.type.startsWith('image/') && !validMimes.includes(file.type)) {
      return { data: null, error: new Error('Invalid file type. Please upload a PNG, JPG, WEBP, GIF, or SVG image.') };
    }

    // 5MB limit
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return { data: null, error: new Error('Image size exceeds 5 MB. Please select a smaller image.') };
    }

    try {
      const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
      const sanitizedExt = fileExt.replace(/[^a-z0-9]/g, '') || 'jpg';
      const fileName = `avatar_${Date.now()}.${sanitizedExt}`;
      const filePath = `${user.id}/${fileName}`;

      // 1. Try uploading to 'avatars' bucket
      let activeBucket = 'avatars';
      let uploadRes = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      // 2. Fallback to 'images' bucket if 'avatars' bucket has not been created yet
      if (uploadRes.error) {
        const isNotFound = 
          uploadRes.error.message?.toLowerCase().includes('bucket not found') ||
          uploadRes.error.statusCode === '404' ||
          uploadRes.error.error === 'Bucket not found';

        if (isNotFound) {
          const fallbackPath = `avatars/${filePath}`;
          const fallbackRes = await supabase.storage
            .from('images')
            .upload(fallbackPath, file, {
              cacheControl: '3600',
              upsert: true,
            });

          if (!fallbackRes.error) {
            uploadRes = fallbackRes;
            activeBucket = 'images';
          }
        }
      }

      if (uploadRes.error) {
        const formattedMsg = getProfileErrorMessage(uploadRes.error, 'Failed to upload avatar image.');
        return { data: null, error: new Error(formattedMsg) };
      }

      // Generate public URL
      const finalStoragePath = activeBucket === 'images' ? `avatars/${filePath}` : filePath;
      const { data: publicUrlData } = supabase.storage
        .from(activeBucket)
        .getPublicUrl(finalStoragePath);

      const publicUrl = publicUrlData?.publicUrl;
      return { data: { publicUrl, path: finalStoragePath }, error: null };
    } catch (err) {
      const formattedMsg = getProfileErrorMessage(err, 'An unexpected error occurred during avatar upload.');
      return { data: null, error: new Error(formattedMsg) };
    }
  };

  // Re-fetch profile manually
  const refreshProfile = useCallback(() => {
    if (user) {
      return fetchProfile(user.id, user);
    }
    return Promise.resolve(null);
  }, [user, fetchProfile]);

  const value = {
    session,
    user,
    profile,
    loading,
    profileLoading,
    isConfigured: isSupabaseConfigured,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    resendConfirmationEmail,
    resetPasswordForEmail,
    updatePassword,
    updateProfile,
    uploadAvatar,
    refreshProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
