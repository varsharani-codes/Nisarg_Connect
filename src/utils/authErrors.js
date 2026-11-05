/**
 * Helper utilities for formatting and identifying Supabase authentication errors.
 */

export function isRateLimitError(error) {
  if (!error) return false;
  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();
  const status = Number(error.status);

  return (
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'rate_limit_exceeded' ||
    code === 'too_many_requests' ||
    message.includes('rate limit') ||
    message.includes('over_email_send_rate_limit') ||
    message.includes('too many requests')
  );
}

export function getAuthErrorMessage(error, defaultMessage = 'An unexpected error occurred.') {
  if (!error) return '';

  if (isRateLimitError(error)) {
    return 'Supabase email rate limit reached: Supabase limits email dispatch to 3-4 emails per hour when using its default email service. No email was sent and the user was not saved. Please wait an hour before trying again, or configure a custom SMTP provider in your Supabase dashboard.';
  }

  const message = String(error.message || '').toLowerCase();

  if (message.includes('user already registered') || message.includes('already registered')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }

  if (message.includes('invalid login credentials') || message.includes('invalid credentials')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }

  if (message.includes('email not confirmed')) {
    return 'Your email address has not been confirmed yet. Please check your inbox for the verification link.';
  }

  if (message.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please verify your internet connection or Supabase URL configuration.';
  }

  return error.message || defaultMessage;
}

export function getProfileErrorMessage(error, defaultMessage = 'Failed to update profile.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();

  if (code === '23505' || message.includes('unique constraint') || message.includes('profiles_username_key')) {
    return 'This username is already taken by another eco member. Please choose a different username.';
  }

  if (message.includes('bucket not found') || message.includes('bucket_not_found') || error.statusCode === '404') {
    return "Storage bucket 'avatars' not found in Supabase. Please run the Phase 2 SQL script in your Supabase SQL Editor or create a public bucket named 'avatars'.";
  }

  if (message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You can only update your own profile and folder.';
  }

  if (message.includes('payload too large') || message.includes('entity too large') || message.includes('exceeded')) {
    return 'The selected image is too large. Avatar images must be 5 MB or smaller.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  return error.message || defaultMessage;
}

export function getPostErrorMessage(error, defaultMessage = 'Failed to publish post.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();

  if (message.includes('bucket not found') || message.includes('bucket_not_found') || error.statusCode === '404') {
    return "Storage bucket 'posts' not found in Supabase. Please run the Phase 3 SQL migration script or ensure the 'posts' public bucket exists.";
  }

  if (message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You can only publish or delete your own posts.';
  }

  if (message.includes('payload too large') || message.includes('entity too large') || message.includes('exceeded')) {
    return 'The attached photo is too large. Post photos must be 10 MB or smaller.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  return error.message || defaultMessage;
}

export function getSavedPostErrorMessage(error, defaultMessage = 'Failed to update bookmark.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();

  if (code === '23505' || message.includes('unique constraint') || message.includes('unique_user_saved_post')) {
    return 'This post is already saved in your bookmarks.';
  }

  if (
    code === '42p01' || 
    code === 'pgrst205' || 
    (message.includes('relation') && message.includes('does not exist')) ||
    message.includes('could not find the table')
  ) {
    return 'Database table "saved_posts" not found. Please run the Phase 4 SQL migration script in your Supabase SQL Editor.';
  }

  if (message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You must be signed in to manage your saved posts.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  return error.message || defaultMessage;
}

export function getLikeErrorMessage(error, defaultMessage = 'Failed to update like status.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();

  if (code === '23505' || message.includes('unique constraint') || message.includes('unique_user_post_like')) {
    return 'You have already liked this post.';
  }

  if (
    code === '42p01' || 
    code === 'pgrst205' || 
    (message.includes('relation') && message.includes('does not exist')) ||
    message.includes('could not find the table')
  ) {
    return 'Database table "likes" not found. Please run the Phase 5 SQL migration script in your Supabase SQL Editor.';
  }

  if (message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You must be signed in to like posts.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  return error.message || defaultMessage;
}

export function getCommentErrorMessage(error, defaultMessage = 'Failed to process comment.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();

  if (
    code === '42p01' || 
    code === 'pgrst205' || 
    (message.includes('relation') && message.includes('does not exist')) ||
    message.includes('could not find the table')
  ) {
    return 'Database table "comments" not found. Please run the Phase 5 SQL migration script in your Supabase SQL Editor.';
  }

  if (code === '42501' || message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You do not have permission to view or manage these comments.';
  }

  if (code === '42703' || (message.includes('column') && message.includes('does not exist'))) {
    return 'Database column mismatch. Please verify that comments table schema uses author_id.';
  }

  if (code === '22p02' || message.includes('invalid input syntax for type uuid')) {
    return 'Invalid post identifier. Unable to query comments for this post.';
  }

  if (code === 'pgrst201' || message.includes('more than one relationship') || message.includes('could not embed')) {
    return 'Database foreign key relationship ambiguity between comments and profiles.';
  }

  if (code === 'pgrst200' || message.includes('could not find a relationship')) {
    return 'Database foreign key relationship not found between comments and profiles.';
  }

  // True offline status check
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Unable to reach the comments service. Please check your connection and try again.';
  }

  return error.message || defaultMessage;
}

export function getIssueErrorMessage(error, defaultMessage = 'Failed to report environmental issue.') {
  if (!error) return '';

  const message = String(error.message || '').toLowerCase();
  const code = String(error.code || '').toLowerCase();

  if (
    code === '42p01' || 
    code === 'pgrst205' || 
    (message.includes('relation') && message.includes('does not exist')) ||
    message.includes('could not find the table')
  ) {
    return 'Database table "issues" not found. Please run the schema migration in your Supabase SQL Editor.';
  }

  if (message.includes('row-level security') || message.includes('policy') || message.includes('permission denied')) {
    return 'Permission denied by Supabase security policies. You must be signed in to submit an issue report.';
  }

  if (message.includes('bucket not found') || message.includes('bucket_not_found') || error.statusCode === '404') {
    return "Storage bucket not found. Please ensure a public 'posts' or 'images' storage bucket exists in Supabase.";
  }

  if (message.includes('payload too large') || message.includes('entity too large') || message.includes('exceeded')) {
    return 'The attached photo is too large. Photos must be 10 MB or smaller.';
  }

  if (message.includes('networkerror') || message.includes('failed to fetch')) {
    return 'Network connection error. Please check your internet connection and try again.';
  }

  return error.message || defaultMessage;
}

