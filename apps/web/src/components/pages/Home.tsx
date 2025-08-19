// import React from 'react';

import AppLayout from '@/components/AppLayout';
import ResumeAnalyzer from '../ResumeAnalyzer';

// type Props = {};

export default function Home() {
  return (
    <AppLayout>
      <div className="grid auto-rows-min gap-4 md:grid-cols-3">
        <div className="bg-muted/50 aspect-video rounded-xl" />
        <div className="bg-muted/50 aspect-video rounded-xl" />
        <div className="bg-muted/50 aspect-video rounded-xl" />
      </div>

    <ResumeAnalyzer />

    </AppLayout>
  );
}
