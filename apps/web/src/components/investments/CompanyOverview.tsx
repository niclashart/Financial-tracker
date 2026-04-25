import Image from 'next/image';
import type { CompanyProfile } from '@financeos/core';

interface CompanyOverviewProps {
  profile: CompanyProfile;
}

export function CompanyOverview({ profile }: CompanyOverviewProps) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className="mb-4 flex items-center gap-3">
        {profile.logo ? (
          <Image src={profile.logo} alt={profile.name} width={40} height={40} className="rounded-md" unoptimized />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-teal-100 text-sm font-bold text-teal-700">
            {profile.ticker.charAt(0)}
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{profile.name}</h3>
          <p className="text-xs text-slate-500">{profile.ticker}</p>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        {profile.sector && (
          <div className="flex justify-between">
            <span className="text-slate-500">Sector</span>
            <span className="font-medium text-slate-900">{profile.sector}</span>
          </div>
        )}
        {profile.industry && (
          <div className="flex justify-between">
            <span className="text-slate-500">Industry</span>
            <span className="font-medium text-slate-900">{profile.industry}</span>
          </div>
        )}
        {profile.employees && (
          <div className="flex justify-between">
            <span className="text-slate-500">Employees</span>
            <span className="font-medium text-slate-900">{profile.employees.toLocaleString()}</span>
          </div>
        )}
        {profile.country && (
          <div className="flex justify-between">
            <span className="text-slate-500">Country</span>
            <span className="font-medium text-slate-900">{profile.country}</span>
          </div>
        )}
        {profile.website && (
          <div className="flex justify-between">
            <span className="text-slate-500">Website</span>
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-teal-600 hover:underline"
            >
              {profile.website.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
      </div>

      {profile.description && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium text-slate-700">About</p>
          <p className="line-clamp-4 text-xs leading-relaxed text-slate-600">{profile.description}</p>
        </div>
      )}
    </div>
  );
}
