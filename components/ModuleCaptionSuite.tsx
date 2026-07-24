'use client';

import React, { useState } from 'react';
import { PlatformCaptions, PropertyListing } from '@/lib/types';
import {
  MessageSquareQuote,
  Copy,
  Check,
  Hash,
  Lightbulb,
  Share2,
  Linkedin,
  Instagram,
  Facebook,
  MessageCircle,
  RefreshCw,
  Sparkles,
  Loader2,
  Send,
  Globe,
  Search,
  Link2
} from 'lucide-react';
import { motion } from 'motion/react';
import { SocialDirectPublisherModal } from '@/components/SocialDirectPublisherModal';

interface ModuleCaptionSuiteProps {
  captions: PlatformCaptions;
  hashtags: string[];
  listing?: PropertyListing;
  onRefreshContent?: () => void;
  isAiGenerating?: boolean;
}

export const ModuleCaptionSuite: React.FC<ModuleCaptionSuiteProps> = ({
  captions,
  hashtags,
  listing,
  onRefreshContent,
  isAiGenerating
}) => {
  const [activePlatform, setActivePlatform] = useState<'linkedin' | 'instagram' | 'facebook' | 'whatsapp' | 'seo'>('linkedin');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  };

  const platforms = [
    {
      id: 'linkedin',
      label: 'LinkedIn',
      icon: Linkedin,
      desc: '3–5 professional sentences for corporate investors & high-net-worth buyers.',
      text: captions.linkedin || ''
    },
    {
      id: 'instagram',
      label: 'Instagram',
      icon: Instagram,
      desc: '1–3 punchy sentences with light emoji usage and call-to-action.',
      text: captions.instagram || ''
    },
    {
      id: 'facebook',
      label: 'Facebook',
      icon: Facebook,
      desc: '2–4 conversational yet structured sentences for community buyers.',
      text: captions.facebook || ''
    },
    {
      id: 'whatsapp',
      label: 'WhatsApp Status',
      icon: MessageCircle,
      desc: 'Max 25 words designed for instant 5-second reader engagement.',
      text: captions.whatsappStatus || ''
    },
    {
      id: 'seo',
      label: 'SEO & Web Listing',
      icon: Globe,
      desc: 'SEO Title, URL Slug, and 150-160 char Meta Description for websites & blogs.',
      text: ''
    }
  ];

  // Calculate SEO properties
  const rawHeadline = listing?.headline || listing?.title || 'Luxury Property For Sale';
  const seoTitle = `${rawHeadline.slice(0, 50)} | ${listing?.location ? listing.location.split(',')[0] : 'Nigeria'} | VannieJay`;
  const cleanSlug = `${rawHeadline.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}${listing?.itemCode ? `-${listing.itemCode.toLowerCase()}` : ''}`;
  
  const rawMeta = `Explore this premium ${listing?.propertyType || 'Property'} in ${listing?.location || 'prime axis'}. ${listing?.price ? `Priced at ${listing.price}. ` : ''}Verified title & instant allocation. Contact VannieJay Business Services today.`;
  const metaDescription = rawMeta.length > 160 ? `${rawMeta.slice(0, 157)}...` : rawMeta;

  // Categorize Hashtags
  const categorizedHashtags = {
    linkedin: [
      '#NigerianRealEstate', '#PropertyInvestment', '#RealEstateROI', '#CommercialProperty', 
      '#LandBanking', '#RealEstateDeveloper', '#CapitalAppreciation'
    ],
    instagram: [
      '#LagosLuxuryHomes', '#InteriorDesignLagos', '#DreamHomeNigeria', '#HouseHuntingLagos', 
      '#PropertyReels', '#VannieJayListings', '#HomeTour'
    ],
    whatsapp: [
      '#LekkiProperties', '#AbujaRealEstate', '#NigeriaProperties', '#DirectMandate', 
      '#InstantAllocation', '#NigeriaPropertyMarket', '#PropertyForSale'
    ]
  };

  const currentPlatformObj = platforms.find((p) => p.id === activePlatform) || platforms[0];
  const allHashtagsStr = hashtags.join(' ');
  const fullBundleText = activePlatform === 'seo'
    ? `Title: ${seoTitle}\nSlug: ${cleanSlug}\nMeta Description: ${metaDescription}`
    : `${currentPlatformObj.text}\n\n${allHashtagsStr}`;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Title Header */}
      <motion.div
        whileHover={{ scale: 1.002 }}
        className="bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
      >
        <div>
          <h2 className="font-heading text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-indigo-500" />
            <span>Multi-Platform Caption, SEO & Hashtag Suite</span>
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Platform-optimized marketing copy & website SEO metadata engineered for real estate audiences.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => handleCopy(fullBundleText, 'full-bundle')}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-4 py-2.5 rounded-full shadow-sm flex items-center gap-2 transition-all cursor-pointer"
          >
            {copiedKey === 'full-bundle' ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Full Bundle Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Caption + Hashtags</span>
              </>
            )}
          </motion.button>

          {listing && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setIsShareModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs px-4 py-2.5 rounded-full shadow-sm flex items-center gap-2 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Direct Auto-Publish</span>
            </motion.button>
          )}

          {onRefreshContent && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onRefreshContent}
              disabled={isAiGenerating}
              className="bg-slate-900 dark:bg-slate-100 disabled:bg-slate-500 text-white dark:text-slate-900 font-medium text-xs px-4 py-2.5 rounded-full shadow-sm flex items-center gap-2 transition-all cursor-pointer"
            >
              {isAiGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Rewriting...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 text-indigo-400" />
                  <span>Refresh AI Captions</span>
                </>
              )}
            </motion.button>
          )}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Platform Captions & SEO Generator */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-5">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Share2 className="w-4 h-4 text-indigo-400" />
            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-slate-100">
              Platform Captions & SEO Metadata
            </h3>
          </div>

          {/* Platform Tab Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {platforms.map((p) => {
              const Icon = p.icon;
              const isActive = activePlatform === p.id;
              return (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  key={p.id}
                  onClick={() => setActivePlatform(p.id as any)}
                  className={`py-2.5 px-2 rounded-2xl border text-xs font-medium transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-sm'
                      : 'bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{p.label}</span>
                </motion.button>
              );
            })}
          </div>

          {/* SEO View Mode */}
          {activePlatform === 'seo' ? (
            <div className="space-y-4 pt-2">
              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-indigo-500" />
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                      Google & Website SEO Optimizer
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-indigo-500 bg-white dark:bg-slate-900 px-2.5 py-0.5 rounded-full border border-indigo-500/20">
                    SEO Ready
                  </span>
                </div>

                {/* SEO Property Title */}
                <div className="space-y-1.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      1. SEO Web Title:
                    </span>
                    <button
                      onClick={() => handleCopy(seoTitle, 'seo-title')}
                      className="text-[10px] font-semibold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'seo-title' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'seo-title' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100 font-mono bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200/50">
                    {seoTitle}
                  </p>
                </div>

                {/* URL Slug */}
                <div className="space-y-1.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                      <Link2 className="w-3 h-3 text-indigo-400" /> 2. Web URL Slug:
                    </span>
                    <button
                      onClick={() => handleCopy(cleanSlug, 'seo-slug')}
                      className="text-[10px] font-semibold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'seo-slug' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'seo-slug' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-xs font-mono text-emerald-600 dark:text-emerald-400 bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200/50">
                    /properties/{cleanSlug}
                  </p>
                </div>

                {/* Meta Description */}
                <div className="space-y-1.5 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      3. Meta Description ({metaDescription.length} / 160 chars):
                    </span>
                    <button
                      onClick={() => handleCopy(metaDescription, 'seo-meta')}
                      className="text-[10px] font-semibold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'seo-meta' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === 'seo-meta' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed bg-slate-50 dark:bg-slate-950 p-2.5 rounded-lg border border-slate-200/50">
                    {metaDescription}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Standard Social Caption Box */
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {currentPlatformObj.desc}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handleCopy(currentPlatformObj.text, currentPlatformObj.id)}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2 rounded-full transition-all flex items-center gap-1.5 cursor-pointer shadow-sm shrink-0"
                >
                  {copiedKey === currentPlatformObj.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Caption</span>
                    </>
                  )}
                </motion.button>
              </div>

              {/* CTA Variation Picker Buttons */}
              <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-indigo-400" /> Suggested Call-to-Action Variations:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    `📩 DM 'WALKTHROUGH' for instant private tour & floorplan details.`,
                    `🔗 Click the link in bio to schedule a private site inspection.`,
                    `💬 Comment 'INSPECT' below and we'll send the full price sheet.`,
                    `📞 Call / WhatsApp direct for verified title & allocation terms.`
                  ].map((cta, cIdx) => (
                    <button
                      key={cIdx}
                      type="button"
                      onClick={() => {
                        const updatedText = `${currentPlatformObj.text}\n\n👉 ${cta}`;
                        handleCopy(updatedText, `cta-${cIdx}`);
                        alert(`CTA copied to clipboard and appended to caption!`);
                      }}
                      className="text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-xl transition-all cursor-pointer shadow-2xs"
                    >
                      {cta.slice(0, 36)}...
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl font-sans text-sm text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                {currentPlatformObj.text || 'No caption generated yet.'}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Categorized Hashtags & Strategy Tips */}
        <div className="lg:col-span-5 space-y-6">
          {/* Categorized Hashtags */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Hash className="w-4 h-4 text-indigo-400" />
                <h3 className="font-heading text-base font-bold text-slate-900 dark:text-slate-100">
                  Categorized Platform Hashtags
                </h3>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleCopy(hashtags.join(' '), 'all-hashtags')}
                className="text-xs text-indigo-500 hover:text-indigo-600 font-semibold flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === 'all-hashtags' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied All</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy All</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Categorized Hashtag Groups */}
            <div className="space-y-3.5">
              {[
                { label: '💼 LinkedIn Professional & B2B', tags: categorizedHashtags.linkedin, keyName: 'cat-linkedin' },
                { label: '📸 Instagram & TikTok Lifestyle', tags: categorizedHashtags.instagram, keyName: 'cat-instagram' },
                { label: '💬 WhatsApp & Local Community', tags: categorizedHashtags.whatsapp, keyName: 'cat-whatsapp' }
              ].map((grp, gIdx) => (
                <div key={gIdx} className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                      {grp.label}
                    </span>
                    <button
                      onClick={() => handleCopy(grp.tags.join(' '), grp.keyName)}
                      className="text-[10px] font-semibold text-indigo-500 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === grp.keyName ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedKey === grp.keyName ? 'Copied' : 'Copy Set'}</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grp.tags.map((ht, htIdx) => (
                      <span
                        key={htIdx}
                        onClick={() => handleCopy(ht, `ht-cat-${gIdx}-${htIdx}`)}
                        className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-[11px] font-mono px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-indigo-400 cursor-pointer transition-all"
                      >
                        {ht}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Marketing Strategy Recommendations */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <Lightbulb className="w-4 h-4 text-indigo-400" />
              <h3 className="font-heading text-base font-bold text-slate-900 dark:text-slate-100">
                VannieJay Strategy Tips
              </h3>
            </div>

            <ul className="space-y-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900 dark:text-slate-100">Catalog Consistency:</strong> Always place Price + Item Code at the top of WhatsApp Broadcasts.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900 dark:text-slate-100">Peak Posting Times:</strong> LinkedIn (8:00 AM – 10:00 AM) and WhatsApp Statuses (6:00 PM – 9:00 PM).
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {listing && (
        <SocialDirectPublisherModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          listing={listing}
          captions={captions}
          hashtags={hashtags}
        />
      )}
    </div>
  );
};

