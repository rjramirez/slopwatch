import React from 'react';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-white mb-4">
            SlopWatch
          </h1>
          <p className="text-xl text-slate-300 mb-8">
            Engineering Intelligence for the AI Coding Era
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
            <div className="bg-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-2">
                Quality Scoring
              </h3>
              <p className="text-slate-300">
                Explainable engineering quality metrics
              </p>
            </div>
            <div className="bg-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-2">
                Slop Detection
              </h3>
              <p className="text-slate-300">
                Identify maintainability risks
              </p>
            </div>
            <div className="bg-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-2">
                Team Analytics
              </h3>
              <p className="text-slate-300">
                Collaboration and health insights
              </p>
            </div>
            <div className="bg-slate-700 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-white mb-2">
                AI Coaching
              </h3>
              <p className="text-slate-300">
                Growth-oriented recommendations
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}