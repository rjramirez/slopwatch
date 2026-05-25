import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { authApi } from '../../lib/api';
import { setToken } from '../../lib/auth';

export default function AuthCallback() {
  const router = useRouter();
  const [status, setStatus] = useState<'loading' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    const { code } = router.query;
    if (!code) return;

    authApi
      .callback(code as string)
      .then((res) => {
        setToken(res.data.token);
        router.replace('/dashboard');
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Authentication failed');
        setStatus('error');
      });
  }, [router.query]);

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-xl mb-4">Authentication failed</div>
          <p className="text-slate-400 mb-6">{error}</p>
          <a href="/auth/login" className="text-blue-400 hover:underline">
            Try again
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-slate-400">Completing sign in...</p>
      </div>
    </div>
  );
}
