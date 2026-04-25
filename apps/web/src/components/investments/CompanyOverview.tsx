import Image from 'next/image';
import type { CompanyProfile } from '@financeos/core';

interface CompanyOverviewProps {
  profile: CompanyProfile;
}

export function CompanyOverview({ profile }: CompanyOverviewProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center gap-3">
        {profile.logo ? (
          <Image src={profile.logo} alt={profile.name} width={40} height={40} className="rounded-md" unoptimized />
        ) : (
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#DA5427]/20 text-sm font-bold text-[#DA5427]">
            {profile.ticker.charAt(0)}
          </div>
        )}
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">{profile.name}</h3>
          <p className="text-xs text-white/[0.5]">{profile.ticker}</p>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        {profile.sector && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">Sector</span>
            <span className="font-medium text-white/[0.9]">{profile.sector}</span>
          </div>
        )}
        {profile.industry && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">Industry</span>
            <span className="font-medium text-white/[0.9]">{profile.industry}</span>
          </div>
        )}
        {profile.employees && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">Employees</span>
            <span className="font-medium text-white/[0.9]">{profile.employees.toLocaleString()}</span>
          </div>
        )}
        {profile.country && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">Country</span>
            <span className="font-medium text-white/[0.9]">{profile.country}</span>
          </div>
        )}
        {profile.website && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">Website</span>
            <a
              href={profile.website}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#DA5427] hover:underline"
            >
              {profile.website.replace(/^https?:\/\//, '')}
            </a>
          </div>
        )}
      </div>

      {profile.description && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-medium text-white/[0.7]">About</p>
          <p className="line-clamp-4 text-xs leading-relaxed text-white/[0.6]">{profile.description}</p>
        </div>
      )}
    </div>
  );
}
