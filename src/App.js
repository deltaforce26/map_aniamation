import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import Papa from 'papaparse';
import { Play, Pause, Square, RotateCcw, Upload, Filter, Settings, Zap, Activity } from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix for default markers in React Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Utility function to parse WKT Point format
const parseWKTPoint = (wktString) => {
  if (!wktString || typeof wktString !== 'string') return null;
  
  const match = wktString.match(/POINT\s*\(\s*([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s*\)/i);
  if (match) {
    return {
      lng: parseFloat(match[1]),
      lat: parseFloat(match[2])
    };
  }
  
  const coordMatch = wktString.match(/([+-]?\d*\.?\d+)[,\s]+([+-]?\d*\.?\d+)/);
  if (coordMatch) {
    const num1 = parseFloat(coordMatch[1]);
    const num2 = parseFloat(coordMatch[2]);
    
    if (num1 >= -90 && num1 <= 90) {
      return { lat: num1, lng: num2 };
    } else {
      return { lng: num1, lat: num2 };
    }
  }
  
  return null;
};

// Generate vibrant modern colors
const generateColor = (id, index) => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
    '#F8C471', '#82E0AA', '#AED6F1', '#E8DAEF', '#FADBD8'
  ];
  return colors[index % colors.length];
};

// Custom hook for map bounds
const MapBoundsUpdater = ({ data, selectedIds }) => {
  const map = useMap();
  
  useEffect(() => {
    if (data.length === 0) return;
    
    const filteredData = selectedIds.length > 0 
      ? data.filter(point => selectedIds.includes(point.id))
      : data;
    
    if (filteredData.length === 0) return;
    
    const bounds = L.latLngBounds(
      filteredData.map(point => [point.coordinates.lat, point.coordinates.lng])
    );
    
    map.fitBounds(bounds, { padding: [20, 20] });
  }, [map, data, selectedIds]);
  
  return null;
};

// File Upload Component with modern glassmorphism design
const FileUpload = ({ onDataLoad, loading }) => {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  
  const handleFile = (file) => {
    if (!file) return;
    
    if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
      alert('Please upload a CSV file');
      return;
    }
    
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const processedData = [];
          const errors = [];
          
          results.data.forEach((row, index) => {
            const point = row.point || row.geometry || row.location || row.coordinates;
            const timestamp = row.timestamp || row.time || row.datetime || row.date;
            const id = row.id || row.track_id || row.user_id || row.entity_id;
            
            if (!point || !timestamp || !id) {
              errors.push(`Row ${index + 1}: Missing required fields`);
              return;
            }
            
            const coordinates = parseWKTPoint(point);
            if (!coordinates) {
              errors.push(`Row ${index + 1}: Invalid point format: ${point}`);
              return;
            }
            
            const parsedTimestamp = new Date(timestamp);
            if (isNaN(parsedTimestamp.getTime())) {
              errors.push(`Row ${index + 1}: Invalid timestamp format: ${timestamp}`);
              return;
            }
            
            processedData.push({
              id: String(id),
              coordinates,
              timestamp: parsedTimestamp,
              originalRow: index + 1
            });
          });
          
          if (errors.length > 0) {
            console.warn('Data parsing errors:', errors);
            alert(`Found ${errors.length} errors while parsing. Processed ${processedData.length} valid rows.`);
          }
          
          if (processedData.length === 0) {
            throw new Error('No valid data found in CSV file. Please check your file format.');
          }
          
          processedData.sort((a, b) => a.timestamp - b.timestamp);
          onDataLoad(processedData);
        } catch (error) {
          alert(`Error processing file: ${error.message}`);
        }
      },
      error: (error) => {
        alert(`Error reading file: ${error.message}`);
      }
    });
  };
  
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };
  
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };
  
  return (
    <div className="relative mb-12">
      {/* Animated background elements */}
      <div className="absolute inset-0 -m-8">
        <div className="absolute top-4 left-12 w-32 h-32 bg-gradient-to-br from-violet-400/30 to-purple-600/30 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute bottom-8 right-16 w-24 h-24 bg-gradient-to-br from-cyan-400/30 to-blue-600/30 rounded-full blur-xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/3 w-20 h-20 bg-gradient-to-br from-pink-400/30 to-rose-600/30 rounded-full blur-lg animate-pulse delay-500"></div>
      </div>

      <div
        className={`relative group transition-all duration-700 ease-out ${
          dragActive 
            ? 'scale-[1.02] shadow-2xl shadow-blue-500/25' 
            : 'hover:scale-[1.01] hover:shadow-xl hover:shadow-indigo-500/20'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {/* Main upload container with glassmorphism */}
        <div className={`relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-16 text-center transition-all duration-700 ${
          dragActive 
            ? 'border-blue-400/50 bg-gradient-to-br from-blue-50/20 via-indigo-50/20 to-purple-50/20' 
            : 'hover:bg-white/15 hover:border-white/30'
        }`}>
          
          {/* Floating orbs inside container */}
          <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
            <div className="absolute top-8 left-16 w-3 h-3 bg-gradient-to-r from-blue-400 to-cyan-500 rounded-full animate-float opacity-60"></div>
            <div className="absolute top-16 right-20 w-2 h-2 bg-gradient-to-r from-purple-400 to-pink-500 rounded-full animate-float opacity-50" style={{animationDelay: '1s'}}></div>
            <div className="absolute bottom-12 left-24 w-2.5 h-2.5 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full animate-float opacity-70" style={{animationDelay: '2s'}}></div>
            <div className="absolute bottom-20 right-12 w-4 h-4 bg-gradient-to-r from-orange-400 to-red-500 rounded-full animate-float opacity-40" style={{animationDelay: '0.5s'}}></div>
          </div>
          
          {/* Central upload icon with enhanced glow */}
          <div className="relative inline-flex items-center justify-center w-28 h-28 mb-8 group-hover:scale-110 transition-transform duration-500">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-700 rounded-2xl blur-lg opacity-30 group-hover:opacity-50 transition-opacity duration-500 animate-pulse"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-700 rounded-2xl shadow-2xl shadow-indigo-500/40"></div>
            <div className="relative backdrop-blur-sm bg-white/10 rounded-2xl w-full h-full flex items-center justify-center border border-white/20">
              <Upload className="text-white drop-shadow-lg" size={44} />
            </div>
          </div>
          
          {/* Enhanced text content */}
          <div className="relative z-10 mb-10">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-slate-800 via-blue-900 to-indigo-900 bg-clip-text text-transparent mb-6 tracking-tight">
              Upload Your Journey Data
            </h2>
            <div className="max-w-2xl mx-auto space-y-5">
              <p className="text-slate-700 text-lg leading-relaxed">
                Transform your location data into stunning visualizations. Drop your CSV file here or click to browse.
              </p>
              
              {/* Required fields with modern pill design */}
              <div className="flex flex-wrap justify-center gap-3 mt-6">
                <div className="group flex items-center gap-2 backdrop-blur-md bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/20 px-4 py-2.5 rounded-full transition-all duration-300 hover:from-blue-500/20 hover:to-cyan-500/20 hover:border-blue-500/30">
                  <div className="w-2.5 h-2.5 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full shadow-sm"></div>
                  <span className="font-mono text-sm font-semibold text-blue-800">point</span>
                </div>
                <div className="group flex items-center gap-2 backdrop-blur-md bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-full transition-all duration-300 hover:from-emerald-500/20 hover:to-teal-500/20 hover:border-emerald-500/30">
                  <div className="w-2.5 h-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full shadow-sm"></div>
                  <span className="font-mono text-sm font-semibold text-emerald-800">timestamp</span>
                </div>
                <div className="group flex items-center gap-2 backdrop-blur-md bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/20 px-4 py-2.5 rounded-full transition-all duration-300 hover:from-purple-500/20 hover:to-pink-500/20 hover:border-purple-500/30">
                  <div className="w-2.5 h-2.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-sm"></div>
                  <span className="font-mono text-sm font-semibold text-purple-800">id</span>
                </div>
              </div>
            </div>
          </div>
          
          {/* Enhanced upload button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="group relative inline-flex items-center gap-4 backdrop-blur-md bg-gradient-to-r from-indigo-600/90 via-purple-600/90 to-pink-600/90 hover:from-indigo-700/95 hover:via-purple-700/95 hover:to-pink-700/95 disabled:from-slate-400/80 disabled:to-slate-500/80 text-white px-12 py-6 rounded-2xl font-bold text-lg transition-all duration-500 transform hover:scale-105 disabled:scale-100 shadow-2xl hover:shadow-indigo-500/30 border border-white/20"
          >
            {/* Button shine effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"></div>
            <div className="absolute inset-0 bg-white/10 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-1000 skew-x-12 rounded-2xl"></div>
            
            {loading ? (
              <>
                <div className="w-7 h-7 border-3 border-white/30 border-t-white rounded-full animate-spin shadow-lg"></div>
                <span className="relative tracking-wide">Processing your data...</span>
              </>
            ) : (
              <>
                <Upload size={28} className="relative drop-shadow-sm" />
                <span className="relative tracking-wide">Choose Your File</span>
              </>
            )}
          </button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={(e) => handleFile(e.target.files[0])}
          className="hidden"
        />
      </div>
      
      {/* Custom CSS for floating animation */}
      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); opacity: 0.4; }
          25% { transform: translateY(-10px) rotate(90deg); opacity: 0.8; }
          50% { transform: translateY(-20px) rotate(180deg); opacity: 1; }
          75% { transform: translateY(-10px) rotate(270deg); opacity: 0.8; }
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

// Modern Filter Panel Component
const FilterPanel = ({ data, selectedIds, onFilterChange }) => {
  const uniqueIds = [...new Set(data.map(point => point.id))].sort();
  
  const handleSelectAll = () => {
    onFilterChange(uniqueIds);
  };
  
  const handleSelectNone = () => {
    onFilterChange([]);
  };
  
  const toggleId = (id) => {
    if (selectedIds.includes(id)) {
      onFilterChange(selectedIds.filter(selectedId => selectedId !== id));
    } else {
      onFilterChange([...selectedIds, id]);
    }
  };
  
  if (uniqueIds.length === 0) return null;
  
  return (
    <div className="relative mb-12">
      {/* Background decoration */}
      <div className="absolute inset-0 -m-6">
        <div className="absolute top-0 right-8 w-24 h-24 bg-gradient-to-bl from-violet-400/20 to-purple-600/20 rounded-full blur-xl"></div>
        <div className="absolute bottom-4 left-12 w-32 h-32 bg-gradient-to-tr from-pink-400/20 to-rose-600/20 rounded-full blur-2xl"></div>
      </div>

      <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 shadow-2xl">
        {/* Modern header section */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 mb-10">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 rounded-2xl blur-md opacity-40 animate-pulse"></div>
              <div className="relative p-4 bg-gradient-to-br from-purple-500 via-pink-500 to-rose-500 rounded-2xl shadow-xl">
                <Filter size={28} className="text-white drop-shadow-sm" />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-bold bg-gradient-to-r from-slate-800 via-purple-900 to-pink-900 bg-clip-text text-transparent mb-2">
                Track Filter
              </h3>
              <p className="text-slate-600 text-lg">Select which paths to visualize on your map</p>
            </div>
          </div>
          
          {/* Action buttons with modern styling */}
          <div className="flex items-center gap-4">
            <button
              onClick={handleSelectAll}
              className="group relative overflow-hidden backdrop-blur-md bg-gradient-to-r from-blue-500/80 to-indigo-600/80 hover:from-blue-600/90 hover:to-indigo-700/90 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-blue-500/30 border border-white/20"
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12"></div>
              <span className="relative">Select All</span>
            </button>
            <button
              onClick={handleSelectNone}
              className="group relative overflow-hidden backdrop-blur-md bg-gradient-to-r from-slate-500/80 to-gray-600/80 hover:from-slate-600/90 hover:to-gray-700/90 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-gray-500/30 border border-white/20"
            >
              <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 skew-x-12"></div>
              <span className="relative">Clear All</span>
            </button>
          </div>
        </div>
        
        {/* Enhanced grid of track selections */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {uniqueIds.map((id, index) => (
            <label key={id} className="group flex items-center gap-4 cursor-pointer p-5 rounded-2xl backdrop-blur-md bg-white/5 hover:bg-white/15 border border-white/10 hover:border-white/25 transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-xl">
              <input
                type="checkbox"
                checked={selectedIds.includes(id)}
                onChange={() => toggleId(id)}
                className="w-5 h-5 text-indigo-600 bg-white/90 backdrop-blur-sm border-2 border-gray-300 rounded-lg focus:ring-indigo-500 focus:ring-2 focus:ring-offset-0 transition-all duration-200 shadow-sm"
              />
              <div 
                className="flex-shrink-0 w-7 h-7 rounded-full shadow-lg ring-2 ring-white/50 group-hover:scale-110 transition-transform duration-300"
                style={{ 
                  backgroundColor: generateColor(id, index),
                  boxShadow: `0 0 20px ${generateColor(id, index)}40, 0 4px 12px rgba(0,0,0,0.15)`
                }}
              />
              <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900 transition-colors duration-300 truncate flex-1">
                {id}
              </span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

// Enhanced Animation Controls Component
const AnimationControls = ({ 
  isPlaying, 
  onPlayPause, 
  onStop, 
  onReset, 
  speed, 
  onSpeedChange, 
  currentTime
}) => {
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toLocaleString();
  };
  
  return (
    <div className="relative mb-12">
      {/* Background elements */}
      <div className="absolute inset-0 -m-6">
        <div className="absolute top-4 left-8 w-28 h-28 bg-gradient-to-br from-emerald-400/25 to-teal-600/25 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute bottom-0 right-12 w-36 h-36 bg-gradient-to-tl from-cyan-400/25 to-blue-600/25 rounded-full blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="relative backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-10 shadow-2xl">
        {/* Header section with enhanced styling */}
        <div className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-8 mb-10">
          <div className="flex items-center gap-6">
            <div className="relative">
              {/* Pulsing background for play state */}
              {isPlaying && (
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 rounded-2xl blur-lg opacity-40 animate-ping"></div>
              )}
              <div className="relative p-5 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 rounded-2xl shadow-xl">
                {isPlaying ? (
                  <Activity size={32} className="text-white drop-shadow-sm" />
                ) : (
                  <Zap size={32} className="text-white drop-shadow-sm" />
                )}
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-bold bg-gradient-to-r from-slate-800 via-emerald-900 to-teal-900 bg-clip-text text-transparent mb-2">
                Animation Controls
              </h3>
              <p className="text-slate-600 text-lg">Control your journey playback experience</p>
            </div>
          </div>
          
          {/* Enhanced speed control */}
          <div className="flex items-center gap-6 backdrop-blur-md bg-gradient-to-r from-indigo-50/50 to-purple-50/50 border border-white/30 rounded-2xl px-8 py-5 shadow-lg">
            <div className="p-3 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl shadow-lg">
              <Settings size={22} className="text-white" />
            </div>
            <div className="flex items-center gap-4">
              <label className="text-sm font-bold text-slate-700 whitespace-nowrap">Playback Speed:</label>
              <select
                value={speed}
                onChange={(e) => onSpeedChange(Number(e.target.value))}
                className="backdrop-blur-md bg-white/90 border-2 border-gray-200 rounded-xl px-5 py-3 text-sm font-bold text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent shadow-lg transition-all duration-300 hover:shadow-xl min-w-[140px]"
              >
                <option value={0.5}>🐌 0.5× Slow</option>
                <option value={1}>⚡ 1× Normal</option>
                <option value={2}>🚀 2× Fast</option>
                <option value={5}>💨 5× Turbo</option>
              </select>
            </div>
          </div>
        </div>
        
        {/* Enhanced control buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-8 mb-10">
          {/* Main play/pause button with enhanced styling */}
          <button
            onClick={onPlayPause}
            className="group relative overflow-hidden flex items-center justify-center w-24 h-24 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 hover:from-emerald-600 hover:via-teal-700 hover:to-cyan-700 text-white rounded-full transition-all duration-500 transform hover:scale-110 shadow-2xl hover:shadow-emerald-500/40"
          >
            {/* Enhanced glow effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-600 rounded-full blur-xl opacity-30 group-hover:opacity-60 transition-opacity duration-500"></div>
            <div className="absolute inset-0 bg-white/20 scale-0 group-hover:scale-100 transition-transform duration-500 rounded-full"></div>
            
            {isPlaying ? (
              <Pause size={36} className="relative drop-shadow-lg" />
            ) : (
              <Play size={36} className="relative drop-shadow-lg ml-1" />
            )}
          </button>
          
          {/* Secondary control buttons */}
          <div className="flex items-center gap-5">
            <button
              onClick={onStop}
              className="group relative overflow-hidden flex items-center justify-center w-18 h-18 bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white rounded-full transition-all duration-300 transform hover:scale-110 shadow-xl hover:shadow-red-500/40"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-[-100%] group-hover:translate-y-[100%] transition-transform duration-700 skew-y-12 rounded-full"></div>
              <Square size={22} className="relative" />
            </button>
            
            <button
              onClick={onReset}
              className="group relative overflow-hidden flex items-center justify-center w-18 h-18 bg-gradient-to-r from-slate-500 to-gray-600 hover:from-slate-600 hover:to-gray-700 text-white rounded-full transition-all duration-300 transform hover:scale-110 shadow-xl hover:shadow-gray-500/40"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-[-100%] group-hover:translate-y-[100%] transition-transform duration-700 skew-y-12 rounded-full"></div>
              <RotateCcw size={22} className="relative" />
            </button>
          </div>
        </div>
        
        {/* Enhanced current time display */}
        {currentTime && (
          <div className="backdrop-blur-md bg-gradient-to-r from-blue-50/60 via-indigo-50/60 to-purple-50/60 border border-white/30 rounded-2xl p-8 shadow-lg">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className={`w-5 h-5 rounded-full ${isPlaying ? 'bg-gradient-to-r from-emerald-500 to-teal-500 animate-pulse' : 'bg-gradient-to-r from-slate-400 to-gray-500'} shadow-lg`}></div>
                {isPlaying && (
                  <div className="absolute inset-0 w-5 h-5 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full blur-sm opacity-50 animate-ping"></div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-4 mb-3">
                  <span className="text-sm font-bold text-slate-600">Current Time:</span>
                  <div className="backdrop-blur-sm bg-white/90 border border-gray-200 rounded-xl px-5 py-3 shadow-md">
                    <span className="font-mono text-sm font-bold text-slate-800">
                      {formatTime(currentTime)}
                    </span>
                  </div>
                </div>
                {isPlaying && (
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <div className="w-2.5 h-2.5 bg-gradient-to-r from-emerald-400 to-teal-500 rounded-full animate-ping shadow-sm"></div>
                    <span className="font-semibold">Animation in progress...</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Enhanced Animated Markers Component
const AnimatedMarkers = ({ data, selectedIds, currentTime, showTrails }) => {
  const uniqueIds = [...new Set(data.map(point => point.id))];
  
  const getVisiblePoints = (id) => {
    const idPoints = data
      .filter(point => point.id === id)
      .filter(point => point.timestamp <= currentTime);
    return idPoints;
  };
  
  const getCurrentPosition = (id) => {
    const idPoints = data.filter(point => point.id === id);
    const visiblePoints = idPoints.filter(point => point.timestamp <= currentTime);
    return visiblePoints.length > 0 ? visiblePoints[visiblePoints.length - 1] : null;
  };
  
  const filteredIds = selectedIds.length > 0 ? selectedIds : uniqueIds;
  
  return (
    <>
      {filteredIds.map((id, index) => {
        const currentPos = getCurrentPosition(id);
        const visiblePoints = getVisiblePoints(id);
        const color = generateColor(id, index);
        
        return (
          <React.Fragment key={id}>
            {/* Enhanced trail line with gradient effect */}
            {showTrails && visiblePoints.length > 1 && (
              <Polyline
                positions={visiblePoints.map(p => [p.coordinates.lat, p.coordinates.lng])}
                color={color}
                weight={4}
                opacity={0.8}
                dashArray="0"
              />
            )}
            
            {/* Enhanced markers with better visual hierarchy */}
            {visiblePoints.map((point, pointIndex) => {
              const isCurrentPosition = pointIndex === visiblePoints.length - 1;
              
              return (
                <Marker
                  key={`${id}-${pointIndex}-${point.timestamp.getTime()}`}
                  position={[point.coordinates.lat, point.coordinates.lng]}
                  icon={L.divIcon({
                    html: isCurrentPosition 
                      ? `<div style="background: linear-gradient(135deg, ${color}, ${color}dd); width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 12px ${color}60, 0 4px 8px rgba(0,0,0,0.3); z-index: 1000; animation: pulse 2s infinite;"></div>`
                      : `<div style="background-color: ${color}; width: 8px; height: 8px; border-radius: 50%; border: 2px solid white; opacity: 0.75; box-shadow: 0 0 4px rgba(0,0,0,0.3);"></div>`,
                    iconSize: isCurrentPosition ? [16, 16] : [8, 8],
                    iconAnchor: isCurrentPosition ? [8, 8] : [4, 4],
                    className: isCurrentPosition ? 'current-marker animate-pulse' : 'trail-marker'
                  })}
                />
              );
            })}
          </React.Fragment>
        );
      })}
    </>
  );
};

// Enhanced Main App Component
const MapAnimationApp = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(null);
  const [showTrails, setShowTrails] = useState(true);
  
  const animationRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedTimeRef = useRef(null);
  
  const minTime = data.length > 0 ? data[0].timestamp : null;
  const maxTime = data.length > 0 ? data[data.length - 1].timestamp : null;
  
  const handleDataLoad = useCallback((newData) => {
    setLoading(true);
    setTimeout(() => {
      setData(newData);
      setCurrentTime(newData.length > 0 ? newData[0].timestamp : null);
      setSelectedIds([]);
      setLoading(false);
    }, 500);
  }, []);
  
  const animate = useCallback(() => {
    if (!minTime || !maxTime || !isPlaying) return;
    
    const now = Date.now();
    if (!startTimeRef.current) {
      startTimeRef.current = now - (pausedTimeRef.current || 0);
    }
    
    const elapsed = (now - startTimeRef.current) * speed;
    const duration = maxTime - minTime;
    
    if (duration <= 1000) {
      setCurrentTime(maxTime);
      setIsPlaying(false);
      startTimeRef.current = null;
      pausedTimeRef.current = null;
      return;
    }
    
    const progress = Math.min(elapsed / duration, 1);
    const newTime = new Date(minTime.getTime() + progress * duration);
    setCurrentTime(newTime);
    
    if (progress < 1) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      setIsPlaying(false);
      startTimeRef.current = null;
      pausedTimeRef.current = null;
    }
  }, [isPlaying, speed, minTime, maxTime, data]);
  
  useEffect(() => {
    if (isPlaying) {
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      if (startTimeRef.current) {
        pausedTimeRef.current = Date.now() - startTimeRef.current;
      }
    }
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, animate]);
  
  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };
  
  const handleStop = () => {
    setIsPlaying(false);
    startTimeRef.current = null;
    pausedTimeRef.current = null;
    setCurrentTime(minTime);
  };
  
  const handleReset = () => {
    setIsPlaying(false);
    startTimeRef.current = null;
    pausedTimeRef.current = null;
    setCurrentTime(minTime);
  };
  
  const defaultCenter = data.length > 0 
    ? [data[0].coordinates.lat, data[0].coordinates.lng]
    : [37.7749, -122.4194];
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-100/80 relative overflow-hidden">
      {/* Enhanced background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-48 -right-48 w-96 h-96 bg-gradient-to-br from-violet-400/20 via-purple-500/15 to-indigo-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-48 -left-48 w-96 h-96 bg-gradient-to-tr from-pink-400/20 via-rose-500/15 to-orange-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/3 left-1/4 w-64 h-64 bg-gradient-to-r from-cyan-400/15 via-blue-500/10 to-indigo-600/15 rounded-full blur-3xl animate-pulse delay-2000"></div>
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-gradient-to-l from-emerald-400/15 via-teal-500/10 to-cyan-600/15 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto p-8">
        {/* Enhanced header section */}
        <header className="mb-16 text-center relative">
          {/* Hero icon with enhanced styling */}
          <div className="relative inline-flex items-center justify-center w-28 h-28 mb-8 group">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-600 rounded-2xl blur-xl opacity-30 group-hover:opacity-50 transition-opacity duration-500 animate-pulse"></div>
            <div className="relative backdrop-blur-md bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-600 rounded-2xl shadow-2xl shadow-indigo-500/30 w-full h-full flex items-center justify-center border border-white/20">
              <svg className="w-14 h-14 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
          
          <h1 className="text-6xl lg:text-7xl font-black bg-gradient-to-r from-slate-900 via-indigo-900 to-purple-900 bg-clip-text text-transparent mb-6 tracking-tight leading-none">
            Motion Track Studio
          </h1>
          <p className="text-slate-600 text-xl lg:text-2xl max-w-4xl mx-auto leading-relaxed font-medium">
            Transform your location data into stunning animated visualizations. Upload CSV files and watch your journeys come alive with beautiful motion trails and interactive controls.
          </p>
        </header>
        
        <FileUpload onDataLoad={handleDataLoad} loading={loading} />
        
        {data.length > 0 && (
          <>
            <FilterPanel
              data={data}
              selectedIds={selectedIds}
              onFilterChange={setSelectedIds}
            />
            
            <AnimationControls
              isPlaying={isPlaying}
              onPlayPause={handlePlayPause}
              onStop={handleStop}
              onReset={handleReset}
              speed={speed}
              onSpeedChange={setSpeed}
              currentTime={currentTime}
            />
            
            {/* Enhanced settings and statistics panel */}
            <div className="mb-12 backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-8 shadow-xl relative overflow-hidden">
              {/* Background decoration */}
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-50/20 via-blue-50/20 to-indigo-50/20 rounded-3xl"></div>
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-blue-400/10 to-transparent rounded-full blur-2xl"></div>
              
              <div className="relative z-10 flex flex-wrap items-center gap-8">
                {/* Enhanced trail toggle */}
                <label className="flex items-center gap-5 cursor-pointer group p-5 rounded-2xl hover:bg-white/10 transition-all duration-300 border border-transparent hover:border-white/20">
                  <input
                    type="checkbox"
                    checked={showTrails}
                    onChange={(e) => setShowTrails(e.target.checked)}
                    className="w-6 h-6 text-indigo-600 bg-white/90 backdrop-blur-sm border-2 border-gray-300 rounded-lg focus:ring-indigo-500 focus:ring-2 transition-all duration-200 shadow-sm"
                  />
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                    </div>
                    <span className="text-sm font-bold text-slate-700 group-hover:text-slate-900 transition-colors duration-300">
                      Show connecting lines
                    </span>
                  </div>
                </label>
                
                {/* Enhanced statistics with modern styling */}
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <div className="flex items-center gap-4 backdrop-blur-md bg-gradient-to-r from-blue-500/10 to-indigo-600/10 border border-blue-500/20 px-6 py-4 rounded-2xl shadow-lg">
                    <div className="w-4 h-4 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full shadow-md"></div>
                    <span className="font-bold text-blue-800">
                      {data.length.toLocaleString()} <span className="font-semibold">total points</span>
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-4 backdrop-blur-md bg-gradient-to-r from-purple-500/10 to-pink-600/10 border border-purple-500/20 px-6 py-4 rounded-2xl shadow-lg">
                    <div className="w-4 h-4 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full shadow-md"></div>
                    <span className="font-bold text-purple-800">
                      {[...new Set(data.map(p => p.id))].length} <span className="font-semibold">unique tracks</span>
                    </span>
                  </div>
                  
                  {currentTime && (
                    <div className="flex items-center gap-4 backdrop-blur-md bg-gradient-to-r from-emerald-500/10 to-teal-600/10 border border-emerald-500/20 px-6 py-4 rounded-2xl shadow-lg">
                      <div className="w-4 h-4 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full shadow-md animate-pulse"></div>
                      <span className="font-bold text-emerald-800">
                        {data.filter(p => p.timestamp <= currentTime).length.toLocaleString()} <span className="font-semibold">points shown</span>
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Enhanced map container */}
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border border-white/30 bg-white/5 backdrop-blur-sm">
              {/* Map glow effect */}
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500/30 via-indigo-500/30 to-purple-500/30 rounded-3xl blur-xl opacity-75"></div>
              
              <div className="relative backdrop-blur-sm bg-white/10 rounded-3xl border border-white/20">
                <MapContainer
                  center={defaultCenter}
                  zoom={13}
                  style={{ height: '650px', width: '100%' }}
                  className="rounded-3xl"
                >
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  />
                  <MapBoundsUpdater data={data} selectedIds={selectedIds} />
                  {currentTime && (
                    <AnimatedMarkers
                      data={data}
                      selectedIds={selectedIds}
                      currentTime={currentTime}
                      showTrails={showTrails}
                    />
                  )}
                </MapContainer>
              </div>
            </div>
          </>
        )}
        
        {/* Enhanced empty state */}
        {data.length === 0 && !loading && (
          <div className="text-center py-24 relative">
            {/* Background decoration for empty state */}
            <div className="absolute inset-0 flex items-center justify-center opacity-5">
              <svg className="w-96 h-96" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
              </svg>
            </div>
            
            <div className="relative z-10">
              <div className="relative inline-flex items-center justify-center w-40 h-40 mb-10 group">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-200/50 via-gray-300/50 to-slate-400/50 rounded-2xl blur-xl opacity-60 group-hover:opacity-80 transition-opacity duration-500"></div>
                <div className="relative backdrop-blur-md bg-gradient-to-br from-slate-100 via-gray-200 to-slate-300 rounded-2xl shadow-2xl w-full h-full flex items-center justify-center border border-white/40">
                  <svg className="w-20 h-20 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
              </div>
              
              <h3 className="text-4xl font-bold bg-gradient-to-r from-slate-700 via-gray-800 to-slate-900 bg-clip-text text-transparent mb-6">
                Ready to Visualize
              </h3>
              <p className="text-slate-600 text-xl max-w-2xl mx-auto leading-relaxed font-medium">
                Upload a CSV file with location data to create stunning animated maps and track movements over time. Your data will come alive with beautiful visualizations.
              </p>
            </div>
          </div>
        )}
      </div>
      
      {/* Custom CSS for enhanced animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .current-marker {
          animation: pulse 2s infinite;
        }
      `}</style>
    </div>
  );
};

export default MapAnimationApp;