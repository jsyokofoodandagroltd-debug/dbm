import React, { useState } from 'react';
import { Download, Share, PlusSquare, X, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import dbmOfficialLogo from '../assets/images/dbm_official_logo.png';

interface PWAInstallButtonProps {
  lang: 'bn' | 'en';
  variant?: 'primary' | 'sidebar' | 'compact' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'primary',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const label = isInstallable
    ? lang === 'bn'
      ? 'অ্যাপ ইনস্টল করুন'
      : 'Install App'
    : isIOS
    ? lang === 'bn'
      ? 'হোম স্ক্রিনে যুক্ত করুন'
      : 'Install on iOS'
    : lang === 'bn'
    ? 'অ্যাপ ডাউনলোড'
    : 'Install App';

  return (
    <>
      {variant === 'card' ? (
        <div className={`flex flex-wrap items-center gap-3.5 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 ${className}`}>
          <img
            src={dbmOfficialLogo}
            alt="DBM App Icon"
            className="w-14 h-14 rounded-2xl object-contain bg-white border border-blue-100 p-1 shadow-sm shrink-0"
          />
          <div className="flex-1 min-w-[160px]">
            <div className="text-xs font-bold text-slate-900">
              {lang === 'bn' ? 'DBM মোবাইল ও ডেস্কটপ অ্যাপ' : 'DBM Mobile & Desktop App'}
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
              {lang === 'bn'
                ? 'এই DBM লোগোটি অ্যাপ আইকন হিসেবে আপনার ডিভাইসে ইনস্টল করে সরাসরি ব্যবহার করুন।'
                : 'Install DBM directly to your home screen or desktop with this official app icon.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {label}
          </button>
        </div>
      ) : variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleAction}
          className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      ) : variant === 'compact' ? (
        <button
          type="button"
          onClick={handleAction}
          title={label}
          aria-label={label}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${className}`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{lang === 'bn' ? 'অ্যাপ ইনস্টল' : 'Install'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors cursor-pointer ${className}`}
        >
          <Smartphone className="w-4 h-4 text-blue-700 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={dbmOfficialLogo}
                  alt="DBM App Icon"
                  className="w-11 h-11 rounded-xl object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {lang === 'bn' ? 'DBM অ্যাপ ইনস্টল করুন' : 'Install DBM App'}
                  </h3>
                  <p className="text-[11px] text-slate-500 truncate">
                    Distributor Business Management
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700 leading-relaxed">
              {isIOS ? (
                <>
                  <p className="font-medium text-slate-900">
                    {lang === 'bn'
                      ? 'iPhone / iPad (Safari) এ ইনস্টল করার নিয়ম:'
                      : 'How to install on iPhone / iPad (Safari):'}
                  </p>
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <Share className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'bn' ? (
                          <>১. Safari ব্রাউজারের নিচে থাকা <strong>Share</strong> বাটনে ট্যাপ করুন।</>
                        ) : (
                          <>1. Tap the <strong>Share</strong> button in Safari toolbar.</>
                        )}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <PlusSquare className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'bn' ? (
                          <>২. নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন এবং <strong>Add</strong> চাপুন।</>
                        ) : (
                          <>2. Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</>
                        )}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <p className="font-medium text-slate-900">
                    {lang === 'bn'
                      ? 'অ্যাপ হিসেবে ইনস্টল করার নিয়ম:'
                      : 'How to install DBM as an app:'}
                  </p>
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <Download className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'bn' ? (
                          <>১. ব্রাউজারের মেনু (⋮) অথবা অ্যাড্রেস বারের <strong>Install / অ্যাপ ইনস্টল</strong> আইকনে ক্লিক করুন।</>
                        ) : (
                          <>1. Open the browser menu (⋮) or click the <strong>Install app</strong> icon in the address bar.</>
                        )}
                      </span>
                    </div>
                    <div className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                      <Smartphone className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>
                        {lang === 'bn' ? (
                          <>২. <strong>Add to Home screen / Install</strong> চাপলে DBM লোগোটি আপনার ফোনের অ্যাপ আইকন হিসেবে যুক্ত হবে।</>
                        ) : (
                          <>2. Tap <strong>Add to Home screen / Install</strong> to add DBM with its official icon.</>
                        )}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {lang === 'bn' ? 'বুঝেছি' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
