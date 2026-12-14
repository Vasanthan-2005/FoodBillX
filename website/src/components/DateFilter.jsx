import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';

const FILTER_OPTIONS = [
  { id: 'daily', label: 'Today / Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'yearly', label: 'Yearly' },
  { id: 'custom', label: 'Custom Dates' },
  { id: 'allTime', label: 'All Time' },
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DateFilter = ({
  currentPeriod,
  refDate,
  periodLabel,
  canStepPrev = true,
  canStepNext = false,
  isCurrentToday,
  availableMonths = [],
  onPeriodChange,
  onStepPeriod,
  onSelectDate,
  onJumpToday,
  onCustomRangeChange,
}) => {
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showMonthModal, setShowMonthModal] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const availableSet = useMemo(() => new Set(availableMonths || []), [availableMonths]);
  const yearsWithData = useMemo(() => {
    const yrs = new Set();
    (availableMonths || []).forEach((ym) => {
      const y = Number(String(ym).split('-')[0]);
      if (y) yrs.add(y);
    });
    return Array.from(yrs).sort((a, b) => a - b);
  }, [availableMonths]);

  const now = new Date();
  const [modalYear, setModalYear] = useState(refDate?.getFullYear?.() || now.getFullYear());

  const openPeriodPicker = () => {
    if (currentPeriod === 'monthly' || currentPeriod === 'yearly') {
      const initialYear =
        yearsWithData.length > 0 && !yearsWithData.includes(refDate?.getFullYear?.())
          ? yearsWithData[yearsWithData.length - 1]
          : refDate?.getFullYear?.() || now.getFullYear();
      setModalYear(initialYear);
      setShowMonthModal(true);
    } else if (currentPeriod === 'custom') {
      setShowCustomModal(true);
    }
  };

  const applyQuickPreset = (daysBack) => {
    const end = new Date();
    const start = new Date();
    if (daysBack === 'thisMonth') {
      start.setDate(1);
    } else {
      start.setDate(end.getDate() - daysBack);
    }
    const fmt = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    setStartDate(fmt(start));
    setEndDate(fmt(end));
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    if (startDate && endDate) {
      const ordered = startDate <= endDate ? [startDate, endDate] : [endDate, startDate];
      onCustomRangeChange(ordered[0], ordered[1]);
      setShowCustomModal(false);
    }
  };

  const isSlicerStatic = currentPeriod === 'allTime' || currentPeriod === 'custom';
  const canOpenCenterPicker =
    currentPeriod === 'monthly' || currentPeriod === 'yearly' || currentPeriod === 'custom';

  const canPrevModalYear =
    yearsWithData.length > 0
      ? yearsWithData.some((y) => y < modalYear)
      : modalYear > 2020;
  const canNextModalYear =
    yearsWithData.length > 0
      ? modalYear < now.getFullYear() && yearsWithData.some((y) => y > modalYear)
      : modalYear < now.getFullYear();

  return (
    <div className="mb-6 no-print">
      <div className="hb-card p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Timeframe Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const isSelected = currentPeriod === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id === 'custom') {
                    setShowCustomModal(true);
                  } else {
                    onPeriodChange(opt.id);
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-[#F97316] to-[#EA580C] text-[#FAF3E0] shadow-md shadow-orange-950/60 border border-amber-300/25'
                    : 'bg-[#0B0A09] hover:bg-stone-800/90 text-stone-400 hover:text-[#FAF3E0] border border-stone-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Date Slicer (< Month Year >) */}
        <div className="flex items-center justify-between gap-2 bg-[#0B0A09] border border-amber-500/18 rounded-xl px-1.5 py-1 min-w-[270px]">
          <button
            type="button"
            onClick={() => onStepPeriod(-1)}
            disabled={isSlicerStatic || !canStepPrev}
            className="p-1.5 rounded-lg hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed text-stone-300 transition-colors"
            title={canStepPrev ? 'Previous period' : 'No earlier data'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={openPeriodPicker}
            disabled={!canOpenCenterPicker}
            className={`flex items-center justify-center gap-2 px-3 py-1 rounded-lg text-center transition-colors ${
              canOpenCenterPicker ? 'hover:bg-stone-800/80 cursor-pointer' : 'cursor-default'
            }`}
            title={canOpenCenterPicker ? 'Click to pick period' : periodLabel}
          >
            <Calendar className="w-4 h-4 text-[#F97316] shrink-0" />
            <span className="font-display text-sm font-bold text-[#FAF3E0]">
              {periodLabel}
            </span>
            {canOpenCenterPicker && <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />}
          </button>

          <div className="flex items-center gap-1">
            {!isCurrentToday && currentPeriod !== 'allTime' && (
              <button
                type="button"
                onClick={onJumpToday}
                className="px-2 py-1 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-1 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span className="hidden sm:inline">Today</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onStepPeriod(1)}
              disabled={isSlicerStatic || !canStepNext}
              className="p-1.5 rounded-lg hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed text-stone-300 transition-colors"
              title={canStepNext ? 'Next period' : 'Already at latest period'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Month / Year Picker Modal */}
      {showMonthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                disabled={!canPrevModalYear}
                onClick={() => {
                  if (yearsWithData.length > 0) {
                    const prev = yearsWithData.filter((y) => y < modalYear);
                    if (prev.length) setModalYear(prev[prev.length - 1]);
                  } else {
                    setModalYear((y) => y - 1);
                  }
                }}
                className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 disabled:opacity-30 text-[#FAF3E0]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-display text-lg font-extrabold text-[#FAF3E0]">
                {modalYear}
              </span>
              <button
                type="button"
                disabled={!canNextModalYear}
                onClick={() => {
                  if (yearsWithData.length > 0) {
                    const nxt = yearsWithData.filter((y) => y > modalYear);
                    if (nxt.length) setModalYear(nxt[0]);
                  } else {
                    setModalYear((y) => y + 1);
                  }
                }}
                className="p-2 rounded-xl bg-stone-900 hover:bg-stone-800 border border-stone-800 disabled:opacity-30 text-[#FAF3E0]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {currentPeriod === 'yearly' ? (
              <div className="flex flex-wrap gap-2 justify-center py-2">
                {(yearsWithData.length > 0 ? [...yearsWithData].reverse() : [now.getFullYear()]).map((yr) => {
                  const isSel = refDate?.getFullYear?.() === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        onSelectDate?.(new Date(yr, 0, 1));
                        setShowMonthModal(false);
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${
                        isSel
                          ? 'bg-[#EA580C] text-[#FAF3E0] border-amber-300/30'
                          : 'bg-[#0B0A09] hover:bg-stone-800 text-stone-200 border-stone-800'
                      }`}
                    >
                      {yr}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {MONTH_NAMES.map((label, idx) => {
                  const monthNum = idx + 1;
                  const ym = `${modalYear}-${String(monthNum).padStart(2, '0')}`;
                  const isFuture =
                    modalYear > now.getFullYear() ||
                    (modalYear === now.getFullYear() && idx > now.getMonth());
                  const hasData =
                    availableSet.size === 0
                      ? modalYear === now.getFullYear() && idx === now.getMonth()
                      : availableSet.has(ym);
                  const disabled = isFuture || !hasData;
                  const isSel =
                    !disabled &&
                    refDate?.getFullYear?.() === modalYear &&
                    refDate?.getMonth?.() === idx;

                  return (
                    <button
                      key={ym}
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onSelectDate?.(new Date(modalYear, idx, 1));
                        setShowMonthModal(false);
                      }}
                      className={`py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                        isSel
                          ? 'bg-[#EA580C] text-[#FAF3E0] border-amber-300/30'
                          : disabled
                          ? 'bg-[#0B0A09]/50 text-stone-600 border-stone-900 cursor-not-allowed'
                          : 'bg-[#0B0A09] hover:bg-orange-500/15 text-stone-200 border-stone-800 hover:border-orange-500/40'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 mt-4 border-t border-stone-800">
              <span className="text-[11px] text-stone-500">Months without records are dimmed</span>
              <button
                type="button"
                onClick={() => setShowMonthModal(false)}
                className="px-3 py-1.5 text-xs font-semibold text-stone-300 hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dual From/To Custom Date Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="hb-card w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-display font-bold text-[#FAF3E0] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#F97316]" />
                <span>Select Custom Date Range</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="p-1 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <button
                type="button"
                onClick={() => applyQuickPreset(6)}
                className="px-2.5 py-1 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-xs font-medium text-stone-300"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset(29)}
                className="px-2.5 py-1 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-xs font-medium text-stone-300"
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => applyQuickPreset('thisMonth')}
                className="px-2.5 py-1 rounded-lg bg-[#0B0A09] hover:bg-stone-800 border border-stone-800 text-xs font-medium text-stone-300"
              >
                This Month
              </button>
            </div>

            <form onSubmit={handleCustomSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    max={now.toLocaleDateString('en-CA')}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-[#0B0A09] border border-stone-800 rounded-xl px-3 py-2 text-sm text-[#FAF3E0] focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    max={now.toLocaleDateString('en-CA')}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-[#0B0A09] border border-stone-800 rounded-xl px-3 py-2 text-sm text-[#FAF3E0] focus:outline-none focus:border-orange-500"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-stone-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-[#FAF3E0] bg-gradient-to-r from-[#F97316] to-[#EA580C] rounded-xl shadow"
                >
                  Apply Dates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
