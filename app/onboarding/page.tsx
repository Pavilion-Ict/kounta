"use client";

import { useState } from 'react';
import { apiFetch } from '@/lib/apiClient';

export default function OnboardingPage() {
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch<{ data?: { id: string } }>('/organizations', {
        method: 'POST',
        body: JSON.stringify({ companyName }),
      });
      if (res?.data?.id) {
        localStorage.setItem('current_org_id', res.data.id);
        document.cookie = `current_org_id=${res.data.id}; path=/; max-age=31536000; SameSite=Lax`;
      }
      // Force a full page reload so the OrganizationProvider refetches memberships
      window.location.href = '/';
    } catch (err: any) {
      setError(err.message || 'Failed to create organization.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-surface border border-line p-10 rounded-2xl shadow-xl">
        <div>
          <div className="flex justify-center mb-2">
            <img src="/icon.png" alt="Kounta Logo" className="w-12 h-12 object-contain" />
          </div>
          <h2 className="mt-2 text-center text-3xl font-extrabold text-ink">
            Welcome to Kounta!
          </h2>
          <p className="mt-2 text-center text-sm text-muted">
            To get started, please create your first organization workspace.
          </p>
        </div>

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          {error && (
            <div className="bg-danger-bg text-danger border border-danger/30 p-3 rounded-md text-sm">
              {error}
            </div>
          )}
          
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label className="sr-only">Company Name</label>
              <input
                type="text"
                required
                className="appearance-none rounded-md relative block w-full px-3 py-2 border border-line-control bg-bg placeholder-muted text-ink focus:outline-none focus:ring-primary focus:border-primary focus:z-10 sm:text-sm"
                placeholder="Your Company Name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isLoading || !companyName.trim()}
              className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50"
            >
              {isLoading ? 'Creating workspace...' : 'Create Workspace'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
