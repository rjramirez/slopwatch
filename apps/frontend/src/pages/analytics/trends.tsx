import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import { analyticsApi } from '../../lib/api';
import { isAuthenticated } from '../../lib/auth';

export default function TrendsPage() {
  const router = useRouter();
  const [orgData, setOrgData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.replace('/auth/login');
      return;
    }
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const res = await analyticsApi.getOrganization();
      setOrgData(res.data.data);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Organization Trends</h1>
        <p className="text-slate-400 mt-1">Engineering quality trends across all repositories</p>
      </div>

      {orgData && (
        <div className="space-y-6">
          {/* Key metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Repositories', value: orgData.metrics.totalRepos, color: 'text-blue-400' },
              { label: 'Pull Requests', value: orgData.metrics.totalPRs, color: 'text-purple-400' },
              { label: 'Avg Score', value: orgData.metrics.avgOrgScore.toFixed(1), color: 'text-green-400' },
              { label: 'Slop Detections', value: orgData.metrics.totalSlopDetections, color: 'text-red-400' },
              { label: 'Developers', value: orgData.metrics.totalDevelopers, color: 'text-yellow-400' },
            ].map((card) => (
              <div key={card.label} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
                <p className="text-slate-400 text-sm">{card.label}</p>
                <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
              </div>
            ))}
          </div>

          {/* Weekly trends */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
            <h2 className="text-white font-semibold mb-4">Weekly Trends (Last 12 Weeks)</h2>
            <div className="space-y-3">
              {orgData.weeklyTrends.slice(0, 12).map((week: any, i: number) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm w-24">
                    {new Date(week.week).toLocaleDateString()}
                  </span>
                  <div className="flex-1 mx-4 bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-blue-500 h-2 rounded-full"
                      style={{ width: `${(week.avgScore / 100) * 100}%` }}
                    />
                  </div>
                  <span className="text-white font-semibold w-12 text-right">
                    {week.avgScore.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Health distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
              <h2 className="text-white font-semibold mb-4">Repository Health</h2>
              <div className="space-y-3">
                {[
                  { label: 'Excellent', value: orgData.healthDistribution.excellent, color: 'bg-green-500' },
                  { label: 'Good', value: orgData.healthDistribution.good, color: 'bg-blue-500' },
                  { label: 'Fair', value: orgData.healthDistribution.fair, color: 'bg-yellow-500' },
                  { label: 'Poor', value: orgData.healthDistribution.poor, color: 'bg-red-500' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-slate-400">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${item.color}`} />
                      <span className="text-white font-semibold">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-800 rounded-xl border border-slate-700 p-6">
              <h2 className="text-white font-semibold mb-4">Score Distribution</h2>
              <div className="space-y-3">
                {[
                  { label: 'Excellent (80+)', value: orgData.scoreDistribution.excellent, color: 'bg-green-500' },
                  { label: 'Good (70-79)', value: orgData.scoreDistribution.good, color: 'bg-blue-500' },
                  { label: 'Fair (60-69)', value: orgData.scoreDistribution.fair, color: 'bg-yellow-500' },
                  { label: 'Poor (<60)', value: orgData.scoreDistribution.poor, color: 'bg-red-500' },
                ].map((item) => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-slate-400">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${item.color}`} />
                      <span className="text-white font-semibold">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
