import { useState, useMemo } from 'react';
import { Target, Plus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CampaignCard } from '../components/campaigns/CampaignCard';
import { CreateCampaignModal } from '../components/campaigns/CreateCampaignModal';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';

export const Campaigns = () => {
  const { campaigns = [] } = useAppContext();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const categories = ['All', 'Reforestation', 'Cleanups', 'Conservation', 'Renewable Energy'];

  const filteredCampaigns = useMemo(() => {
    if (selectedFilter === 'All') return campaigns;
    return campaigns.filter(c => {
      const text = `${c.title} ${c.description} ${c.category || ''}`.toLowerCase();
      return text.includes(selectedFilter.toLowerCase());
    });
  }, [campaigns, selectedFilter]);

  const totalParticipants = useMemo(() => {
    return campaigns.reduce((acc, c) => acc + (c.participants || 0), 0);
  }, [campaigns]);

  const activeMovementsCount = campaigns.length;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 duration-500 space-y-6 pb-12">
      <PageHeader
        category="Community Movements"
        title="Environmental Campaigns"
        icon={Target}
        description="Join citizen-led conservation drives, urban tree planting movements, and river cleanups across Pune and Pimpri-Chinchwad."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-3 bg-slate-50 dark:bg-[#18271e] p-2 rounded-2xl border border-slate-200 dark:border-[#263c2e] text-xs">
              <div className="text-right">
                <span className="block font-bold text-slate-900 dark:text-white">
                  {totalParticipants.toLocaleString()}
                </span>
                <span className="text-[10px] text-slate-400">Total Participants</span>
              </div>
              <div className="w-px h-6 bg-slate-200 dark:bg-slate-700" />
              <div className="text-right">
                <span className="block font-bold text-eco-600 dark:text-eco-400">
                  {activeMovementsCount}
                </span>
                <span className="text-[10px] text-slate-400">Active Goals</span>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="rounded-2xl gap-1.5 px-4 py-2 font-semibold shadow-xs cursor-pointer min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>Launch Campaign</span>
            </Button>
          </div>
        }
      />

      {/* Filter Categories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {categories.map(cat => {
          const isSelected = selectedFilter === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isSelected
                  ? 'bg-eco-600 text-white shadow-xs'
                  : 'bg-white dark:bg-[#121c16] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#1c2c22] border border-slate-200 dark:border-slate-800'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Campaigns Grid */}
      {filteredCampaigns.length === 0 ? (
        <div className="py-12 text-center rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800 p-6">
          <Target className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
            No campaigns found for &ldquo;{selectedFilter}&rdquo;
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
            Try selecting a different filter category to explore other active conservation campaigns.
          </p>
          <button
            onClick={() => setSelectedFilter('All')}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-eco-600 hover:bg-eco-700 text-white transition-colors cursor-pointer"
          >
            Show All Campaigns
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredCampaigns.map(campaign => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}

      {/* Create Campaign Modal */}
      <CreateCampaignModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
};
