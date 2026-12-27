import type { CompanyProfile } from '@financeos/core';
import { CompanyLogo } from '@/components/investments/CompanyLogo';

interface CompanyOverviewProps {
  profile: CompanyProfile;
  locale?: string;
}

export function CompanyOverview({ profile, locale = 'en' }: CompanyOverviewProps) {
  return (
    <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.03] p-5 backdrop-blur-xl">
      <div className="mb-4 flex items-center gap-3">
        <CompanyLogo src={profile.logo} ticker={profile.ticker} alt={profile.name} size="md" />
        <div>
          <h3 className="text-sm font-semibold text-white/[0.9]">{profile.name}</h3>
          <p className="text-xs text-white/[0.5]">{profile.ticker}</p>
        </div>
      </div>

      <div className="space-y-3 text-xs">
        {profile.sector && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Sektor' : 'Sector'}</span>
            <span className="font-medium text-white/[0.9]">{profile.sector}</span>
          </div>
        )}
        {profile.industry && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Branche' : 'Industry'}</span>
            <span className="font-medium text-white/[0.9]">{profile.industry}</span>
          </div>
        )}
        {profile.employees && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Mitarbeitende' : 'Employees'}</span>
            <span className="font-medium text-white/[0.9]">{profile.employees.toLocaleString(locale === 'de' ? 'de-DE' : 'en-US')}</span>
          </div>
        )}
        {profile.country && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Land' : 'Country'}</span>
            <span className="font-medium text-white/[0.9]">{profile.country}</span>
          </div>
        )}
        {profile.website && (
          <div className="flex justify-between">
            <span className="text-white/[0.5]">{locale === 'de' ? 'Webseite' : 'Website'}</span>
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
          <p className="mb-1 text-xs font-medium text-white/[0.7]">{locale === 'de' ? 'Über das Unternehmen' : 'About'}</p>
          <p className="line-clamp-4 text-xs leading-relaxed text-white/[0.6]">{profile.description}</p>
        </div>
      )}
    </div>
  );
}
