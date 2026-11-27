import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import CollegeClaimForm from '../components/CollegeClaimForm';

export default function ClaimAccount() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-900">
          {/* Header */}
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
              <GraduationCap size={28} />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Activate College Account
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Verify your College Student ID against the campus whitelist
            </p>
          </div>

          {/* Form */}
          <CollegeClaimForm />

          {/* Navigation Links */}
          <div className="mt-6 border-t border-gray-100 pt-4 text-center text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
            Already verified your account?{' '}
            <Link
              to="/sign-in"
              className="font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
