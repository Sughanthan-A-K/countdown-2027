import React, { useState } from 'react';
import { X, Plus, Trash2, Play, Pause, RotateCcw, Copy, Check } from 'lucide-react';

export default function Dec17KeyframeToolbox({
  keyframes,
  onAddKeyframe,
  onUpdateKeyframe,
  onDeleteKeyframe,
  onResetKeyframes,
  imageTransform,
  onUpdateImageTransform,
  onResetImageTransform,
  cardRotate = 0,
  onUpdateCardRotate,
  currentTime,
  duration,
  isPlaying,
  onTogglePlay,
  onSeek,
  onClose,
}) {
  const [copied, setCopied] = useState(false);

  const copyConfig = () => {
    const payload = JSON.stringify({ cardRotate, keyframes, imageTransform }, null, 2);
    navigator.clipboard?.writeText(payload).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => {});
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-[360px] bg-neutral-950/95 border-l border-emerald-500/40 text-white z-[3000] flex flex-col shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800">
        <div>
          <h3 className="text-xs font-black tracking-[0.2em] uppercase text-emerald-400">
            Dec 17 Keyframe Studio
          </h3>
          <p className="text-[10px] text-neutral-400">Shortcut: Shift + D</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={copyConfig}
            title="Copy JSON Config"
            className="px-2 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center gap-1 text-[10px] font-bold"
          >
            {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* 17th Card Rotation */}
        <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300">17th Card Rotate: {cardRotate}°</span>
            <div className="flex gap-1">
              <button
                onClick={() => onUpdateCardRotate(-90)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] text-emerald-300"
              >
                -90° Left
              </button>
              <button
                onClick={() => onUpdateCardRotate(0)}
                className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] text-neutral-300"
              >
                0°
              </button>
              <button
                onClick={() => onUpdateCardRotate(0)}
                className="text-[10px] text-neutral-400 hover:text-white flex items-center gap-1 ml-1"
              >
                <RotateCcw size={11} /> Reset
              </button>
            </div>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={cardRotate}
            onChange={(e) => onUpdateCardRotate(parseFloat(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </div>

        {/* Video Scrubber & Playback */}
        <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300">Video Timeline</span>
            <span className="font-mono text-[11px] text-neutral-300">
              {currentTime.toFixed(1)}s / {(duration || 0).toFixed(1)}s
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onTogglePlay}
              className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/30"
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <input
              type="range"
              min={0}
              max={duration || 70}
              step={0.1}
              value={currentTime}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="flex-1 accent-emerald-400"
            />
          </div>
          <button
            onClick={() => onAddKeyframe(Number(currentTime.toFixed(1)))}
            className="w-full py-1.5 rounded-lg bg-emerald-500 text-black font-bold flex items-center justify-center gap-1.5 hover:bg-emerald-400"
          >
            <Plus size={14} /> Add Keyframe at {currentTime.toFixed(1)}s
          </button>
        </div>

        {/* Keyframes List */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-neutral-200 uppercase tracking-wider text-[11px]">
              Video Keyframes ({keyframes.length})
            </span>
            <button
              onClick={onResetKeyframes}
              className="text-[10px] text-neutral-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw size={11} /> Reset
            </button>
          </div>

          {keyframes.map((kf, idx) => (
            <div key={kf.id} className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2">
              <div className="flex items-center justify-between">
                <button
                  onClick={() => onSeek(kf.time)}
                  className="font-mono font-bold text-emerald-400 hover:underline"
                >
                  #{idx + 1} @ {kf.time.toFixed(1)}s
                </button>
                {keyframes.length > 1 && (
                  <button
                    onClick={() => onDeleteKeyframe(kf.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="flex flex-col gap-0.5">
                  <span className="text-neutral-400">Time (s)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={kf.time}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'time', parseFloat(e.target.value) || 0)}
                    className="bg-neutral-950 border border-neutral-700 rounded px-2 py-1 text-white"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Zoom: {kf.scale}x</span>
                    <button type="button" onClick={() => onUpdateKeyframe(kf.id, 'scale', 1)} className="text-[9px] text-neutral-400 hover:text-white">Reset</button>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="3"
                    step="0.05"
                    value={kf.scale}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'scale', parseFloat(e.target.value))}
                    className="accent-emerald-400"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Rotate: {kf.rotate}°</span>
                    <button type="button" onClick={() => onUpdateKeyframe(kf.id, 'rotate', 0)} className="text-[9px] text-neutral-400 hover:text-white">Reset</button>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="1"
                    value={kf.rotate}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'rotate', parseFloat(e.target.value))}
                    className="accent-emerald-400"
                  />
                </label>
                <label className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Move X: {kf.x}px</span>
                    <button type="button" onClick={() => onUpdateKeyframe(kf.id, 'x', 0)} className="text-[9px] text-neutral-400 hover:text-white">Reset</button>
                  </div>
                  <input
                    type="range"
                    min="-200"
                    max="200"
                    step="2"
                    value={kf.x}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'x', parseFloat(e.target.value))}
                    className="accent-emerald-400"
                  />
                </label>
                <label className="col-span-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Move Y: {kf.y}px</span>
                    <button type="button" onClick={() => onUpdateKeyframe(kf.id, 'y', 0)} className="text-[9px] text-neutral-400 hover:text-white">Reset</button>
                  </div>
                  <input
                    type="range"
                    min="-200"
                    max="200"
                    step="2"
                    value={kf.y}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'y', parseFloat(e.target.value))}
                    className="accent-emerald-400"
                  />
                </label>
                <label className="col-span-2 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300">Card Rotate: {kf.cardRotate ?? 0}°</span>
                    <button type="button" onClick={() => onUpdateKeyframe(kf.id, 'cardRotate', 0)} className="text-[9px] text-emerald-300 hover:text-white">Reset</button>
                  </div>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step="1"
                    value={kf.cardRotate ?? 0}
                    onChange={(e) => onUpdateKeyframe(kf.id, 'cardRotate', parseFloat(e.target.value))}
                    className="accent-emerald-400"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {/* AD1.jpg Image Controls */}
        <div className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-300">AD1.jpg Image Transform</span>
            <button
              onClick={onResetImageTransform}
              className="text-[10px] text-neutral-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw size={11} /> Reset
            </button>
          </div>
          <label className="flex flex-col gap-0.5 text-[11px]">
            <span className="text-neutral-400">Zoom (Scale): {imageTransform.scale}x</span>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.05"
              value={imageTransform.scale}
              onChange={(e) => onUpdateImageTransform('scale', parseFloat(e.target.value))}
              className="accent-emerald-400"
            />
          </label>
          <label className="flex flex-col gap-0.5 text-[11px]">
            <span className="text-neutral-400">Move X: {imageTransform.x}px</span>
            <input
              type="range"
              min="-200"
              max="200"
              step="2"
              value={imageTransform.x}
              onChange={(e) => onUpdateImageTransform('x', parseFloat(e.target.value))}
              className="accent-emerald-400"
            />
          </label>
          <label className="flex flex-col gap-0.5 text-[11px]">
            <span className="text-neutral-400">Move Y (Up/Down): {imageTransform.y}px</span>
            <input
              type="range"
              min="-200"
              max="200"
              step="2"
              value={imageTransform.y}
              onChange={(e) => onUpdateImageTransform('y', parseFloat(e.target.value))}
              className="accent-emerald-400"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
