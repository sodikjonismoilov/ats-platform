import React, { useEffect, useMemo, useState } from 'react';
import type { Route } from './+types/resume';
import Navbar from '~/components/Navbar';
import { usePuterStore } from '~/lib/puter';
import { useNavigate, useParams } from 'react-router';

interface StoredResumeData {
  id: string;
  resumePath: string;
  imagePath: string;
  companyName: string;
  jobTitle: string;
  jobDescription: string;
  feedback: any;
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: 'Resume Analysis - HireMind' },
    { name: 'description', content: 'AI feedback for your resume.' },
  ];
}

export default function Resume() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth, kv } = usePuterStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<StoredResumeData | null>(null);

  useEffect(() => {
    if (!auth.isAuthenticated) {
      navigate(`/auth?next=/resume/${id ?? ''}`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auth.isAuthenticated]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) {
        setError('Invalid resume id.');
        setLoading(false);
        return;
      }
      try {
        const value = await kv.get(`resume:${id}`);
        if (cancelled) return;
        if (!value) {
          setError('Resume analysis not found.');
        } else {
          try {
            const parsed: StoredResumeData = JSON.parse(value);
            setData(parsed);
          } catch (e) {
            setError('Failed to parse stored analysis data.');
          }
        }
      } catch (e: any) {
        setError(e?.message || 'Failed to load analysis.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [id, kv]);

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />
      <section className="main-section">
        <div className="page-heading py-16">
          <h1>Resume Analysis</h1>
          {loading && <h2>Loading analysis ...</h2>}
          {!loading && error && (
            <div className="space-y-4">
              <h2 className="text-red-600">{error}</h2>
              <button className="primary-button" onClick={() => navigate('/upload')}>Go back</button>
            </div>
          )}
          {!loading && !error && data && (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="flex flex-col gap-2">
                <h2 className="!text-black font-bold break-words">{data.companyName}</h2>
                <h3 className="text-lg break-words text-grey-500">{data.jobTitle}</h3>
              </div>
              <div className="gradient-border">
                <div className="w-full h-full">
                  <img src={data.imagePath} alt="resume" className="w-full h-[350px] max-sm:h-[200px] object-cover object-top" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold">AI Feedback</h3>
                <pre className="whitespace-pre-wrap break-words bg-white/60 p-4 rounded-md text-sm">
                  {JSON.stringify(data.feedback, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
