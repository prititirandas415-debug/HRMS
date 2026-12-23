import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AuthUser, Employee } from '../types';
import { api, getToken, removeToken, setToken } from '../services/api';

interface AuthContextType {
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (loginIdOrEmail: string, password: string) => Promise<{ success: boolean; role?: string; error?: string }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function toEmployee(user: Record<string, unknown>): Employee {
  const name = typeof user.name === 'string' ? user.name : '';
  const nameParts = name.split(' ');
  const role = String(user.role || 'employee').toLowerCase();
  return {
    id: String(user.id || user._id || ''),
    loginId: String(user.loginId || ''),
    role: role === 'admin' ? 'admin' : role === 'hr' ? 'hr' : 'employee',
    companyId: String(user.companyId || ''),
    firstName: String(user.firstName || nameParts[0] || ''),
    lastName: String(user.lastName || nameParts.slice(1).join(' ') || ''),
    email: String(user.email || ''),
    phone: String(user.phone || ''),
    profilePictureUrl: typeof user.profilePictureUrl === 'string' ? user.profilePictureUrl : undefined,
    aboutMe: typeof user.aboutMe === 'string' ? user.aboutMe : '',
    skills: Array.isArray(user.skills) ? user.skills.map(String) : [],
    certifications: Array.isArray(user.certifications) ? user.certifications.map(String) : [],
    interests: Array.isArray(user.interests) ? user.interests.map(String) : [],
    department: String(user.department || ''),
    title: String(user.title || user.designation || ''),
    managerId: user.managerId ? String(user.managerId) : undefined,
    dateOfBirth: String(user.dateOfBirth || ''),
    currentAddress: String(user.currentAddress || ''),
    permanentAddress: String(user.permanentAddress || ''),
    personalEmail: typeof user.personalEmail === 'string' ? user.personalEmail : '',
    gender: (['male', 'female', 'other'].includes(String(user.gender)) ? user.gender : 'other') as Employee['gender'],
    maritalStatus: (['single', 'married', 'divorced', 'widowed'].includes(String(user.maritalStatus))
      ? user.maritalStatus
      : 'single') as Employee['maritalStatus'],
    panNumber: String(user.panNumber || ''),
    aadharNumber: String(user.aadharNumber || ''),
    bloodGroup: String(user.bloodGroup || ''),
    dateOfJoining: String(user.dateOfJoining || ''),
    password: '',
  };
}

function buildAuthUser(user: Record<string, unknown>): AuthUser {
  const role = String(user.role || 'employee').toLowerCase();
  return {
    employee: toEmployee(user),
    company: {
      id: String(user.companyId || ''),
      code: '',
      name: '',
    },
    isAdmin: role === 'admin',
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      if (!getToken()) {
        if (active) setIsRestoring(false);
        return;
      }
      const result = await api.get<Record<string, unknown>>('/auth/me');
      if (!active) return;
      if (result.success && result.data) {
        setCurrentUser(buildAuthUser(result.data));
      } else {
        removeToken();
        localStorage.removeItem('hrms_current_user');
      }
      setIsRestoring(false);
    }
    restoreSession();
    return () => { active = false; };
  }, []);

  const login = useCallback(async (loginIdOrEmail: string, password: string) => {
    const result = await api.post<{ token: string; user: Record<string, unknown> }>(
      '/auth/login',
      { loginIdOrEmail, password },
    );
    if (!result.success || !result.data) {
      return { success: false, error: result.error || 'Sign in failed.' };
    }
    setToken(result.data.token);
    setCurrentUser(buildAuthUser(result.data.user));
    return { success: true, role: String(result.data.user.role || '') };
  }, []);

  const logout = useCallback(() => {
    void api.post('/auth/logout', {});
    setCurrentUser(null);
    removeToken();
    localStorage.removeItem('hrms_current_user');
  }, []);

  if (isRestoring) return null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: !!currentUser,
        isAdmin: currentUser?.isAdmin ?? false,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
