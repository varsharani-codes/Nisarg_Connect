import { useState, useMemo } from 'react';
import { AlertTriangle, Users, MapPin, CheckCircle, Clock, ShieldAlert, Plus, Camera } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { detectNearbyDuplicates, PUNE_NEIGHBOURHOODS } from '../../services/pulseService';
import { formatTimeAgo } from '../../utils/formatTime';

export const CommunitySignalFeed = ({ selectedNeighborhoodId, currentLocation }) => {
  const { issues, issuesLoading, setReportModalOpen } = useAppContext();
  const [filterScope, setFilterScope] = useState('neighbourhood'); // 'neighbourhood' | 'all'
  const [previewImage, setPreviewImage] = useState(null);

  const currentNeighborhood = currentLocation || PUNE_NEIGHBOURHOODS.find(n => n.id === selectedNeighborhoodId) || PUNE_NEIGHBOURHOODS[0];

  // Filter issues based on scope
  const filteredIssues = useMemo(() => {
    if (!issues || !Array.isArray(issues)) return [];

    if (filterScope === 'all') {
      return issues;
    }

    // Filter to selected neighborhood matching either neighborhood ID or area/name substrings
    const targetName = (currentNeighborhood.name || '').toLowerCase();
    const targetArea = (currentNeighborhood.area || currentNeighborhood.sector || '').toLowerCase();

    return issues.filter(issue => {
      if (issue.neighborhood && issue.neighborhood === selectedNeighborhoodId) {
        return true;
      }
      const loc = (issue.location || '').toLowerCase();
      const desc = (issue.description || '').toLowerCase();
      return (
        loc.includes(targetName) ||
        loc.includes(targetArea) ||
        desc.includes(targetName) ||
        desc.includes(targetArea)
      );
    });
  }, [issues, filterScope, selectedNeighborhoodId, currentNeighborhood]);

  // Run duplicate / localized cluster detection
  const duplicates = useMemo(() => {
    return detectNearbyDuplicates(filteredIssues, 2.5);
  }, [filteredIssues]);

  const duplicateMap = useMemo(() => {
    const map = new Map();
    duplicates.forEach(d => {
      map.set(d.primaryIssueId, d);
      map.set(d.secondaryIssueId, d);
    });
    return map;
  }, [duplicates]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Resolved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
            <CheckCircle className="w-3 h-3" />
            Resolved
          </span>
        );
      case 'Under Review':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300">
            <Clock className="w-3 h-3" />
            Under Review
          </span>
        );
      case 'Rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300">
            <AlertTriangle className="w-3 h-3" />
            Not Substantiated
          </span>
        );
      case 'Submitted':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
            <AlertTriangle className="w-3 h-3" />
            Community Submitted
          </span>
        );
    }
  };

  return (
    <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-[#e6e9e1] dark:border-[#223328] shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-400 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Ground Community Signal
            </h2>
            <span className="text-[11px] text-slate-400">
              Crowdsourced neighbourhood observations & evidence
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Scope Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-[#18271e] p-1 rounded-2xl border border-slate-200 dark:border-[#263c2e]">
            <button
              onClick={() => setFilterScope('neighbourhood')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterScope === 'neighbourhood'
                  ? 'bg-white dark:bg-[#101712] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              This Ward
            </button>
            <button
              onClick={() => setFilterScope('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterScope === 'all'
                  ? 'bg-white dark:bg-[#101712] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All Pune / PCMC
            </button>
          </div>

          <button
            onClick={() => setReportModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl font-semibold text-xs bg-amber-600 hover:bg-amber-700 text-white transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Report Issue</span>
          </button>
        </div>
      </div>

      {/* Cluster Notice if duplicates detected */}
      {duplicates.length > 0 && (
        <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
          <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Localized Cluster Detected:</span>{' '}
            {duplicates.length} overlapping report{duplicates.length > 1 ? 's' : ''} identified in close proximity within the past 7 days. Multiple independent citizen reports reinforce signal reliability.
          </div>
        </div>
      )}

      {/* Issues List */}
      <div className="space-y-3">
        {issuesLoading && filteredIssues.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            Loading community reports...
          </div>
        ) : filteredIssues.length === 0 ? (
          <div className="py-8 text-center bg-slate-50 dark:bg-[#16241c] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
            <CheckCircle className="w-8 h-8 text-eco-600 dark:text-eco-400 mx-auto mb-2 opacity-80" />
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              No community reports yet
            </p>
            <p className="text-[11px] text-slate-400 mt-1 max-w-sm mx-auto">
              No open reports logged in this area yet. Spot an uncollected garbage pile, smoky burning, or untreated discharge? Be the first to lodge a verified report.
            </p>
            <button
              onClick={() => setReportModalOpen(true)}
              className="mt-3 px-4 py-1.5 rounded-xl text-xs font-semibold bg-eco-600 hover:bg-eco-700 text-white transition-colors cursor-pointer"
            >
              Lodge Community Report
            </button>
          </div>
        ) : (
          filteredIssues.map((issue) => {
            const hasDuplicate = duplicateMap.has(issue.id);

            return (
              <div
                key={issue.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] transition-all hover:border-slate-300 dark:hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded-lg bg-white dark:bg-[#1e3025] border border-slate-200 dark:border-slate-700">
                      {issue.category}
                    </span>
                    {getStatusBadge(issue.status)}
                    {issue.isRealSupabase ? (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60" title="Synchronized from Supabase database">
                        Database Record
                      </span>
                    ) : issue.isLocalSeed ? (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700" title="Demonstration baseline report">
                        Seed Signal
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60" title="Stored in local browser state">
                        Local Report
                      </span>
                    )}
                    {hasDuplicate && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                        ⚡ Cluster Signal
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatTimeAgo(issue.created_at)}
                  </span>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-200 mb-3 leading-relaxed">
                  {issue.description}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 truncate max-w-[240px]">
                    <MapPin className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400 shrink-0" />
                    <span className="truncate">{issue.location || 'Pune Metropolitan Area'}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-400">
                      By {issue.reporter_name || 'Community Member'}
                    </span>

                    {issue.image_url && (
                      <button
                        onClick={() => setPreviewImage(issue.image_url)}
                        className="flex items-center gap-1 text-eco-600 dark:text-eco-400 font-semibold hover:underline cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Evidence Photo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-xl max-h-[85vh] bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl p-2">
            <img
              src={previewImage}
              alt="Community evidence"
              className="w-full h-auto max-h-[75vh] object-contain rounded-2xl"
            />
            <div className="p-3 text-center">
              <button
                onClick={() => setPreviewImage(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-slate-700"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
