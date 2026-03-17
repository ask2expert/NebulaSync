import { useAuthStore } from '@/stores/authStore';

export function useAuth() {
  const {
    firebaseUser,
    profile,
    isLoading,
    error,
    signIn,
    signUp,
    signOut,
    resetPassword,
    clearError,
    refreshProfile,
  } = useAuthStore();

  const isAuthenticated = !!firebaseUser;
  const uid = firebaseUser?.uid ?? null;
  const displayName = profile?.displayName ?? firebaseUser?.displayName ?? 'User';
  const email = profile?.email ?? firebaseUser?.email ?? '';

  return {
    firebaseUser,
    profile,
    isAuthenticated,
    isLoading,
    error,
    uid,
    displayName,
    email,
    signIn,
    signUp,
    signOut,
    resetPassword,
    clearError,
    refreshProfile,
  };
}
