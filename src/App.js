import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import Papa from 'papaparse';
import { Play, Pause, Square, RotateCcw, Upload, Filter, Settings, Zap, Activity, SkipForward, SkipBack, Clock } from 'lucide-react';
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

// Progress Bar Component
const ProgressBar = ({ currentTime, minTime, maxTime, onSeek, disabled }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragProgress, setDragProgress] = useState(0);
  const progressRef = useRef(null);

  const progress = React.useMemo(() => {
    if (!minTime || !maxTime || !currentTime) return 0;
    const duration = maxTime - minTime;
    if (duration <= 0) return 1;
    return Math.min((currentTime - minTime) / duration, 1);
  }, [currentTime, minTime, maxTime]);

  const handleMouseDown = (e) => {
    if (disabled || !progressRef.current) return;
    setIsDragging(true);
    handleMouseMove(e);
  };

  const handleMouseMove = (e) => {
    if (!progressRef.current || (!isDragging && e.type === 'mousemove')) return;
    
    const rect = progressRef.current.getBoundingClientRect();
    const newProgress = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    
    if (isDragging) {
      setDragProgress(newProgress);
    }
  };

  const handleMouseUp = () => {
    if (isDragging && onSeek) {
      const newTime = new Date(minTime.getTime() + dragProgress * (maxTime - minTime));
      onSeek(newTime);
    }
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragProgress, minTime, maxTime]);

  const displayProgress = isDragging ? dragProgress : progress;
  const displayTime = isDragging 
    ? new Date(minTime.getTime() + dragProgress * (maxTime - minTime))
    : currentTime;

  return (
    <div className="w-full space-y-3">
      <div 
        ref={progressRef}
        className="relative h-3 bg-gray-200 rounded-full cursor-pointer group shadow-inner"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        {/* Progress track */}
        <div 
          className="absolute top-0 left-0 h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-150 shadow-sm"
          style={{ width: `${displayProgress * 100}%` }}
        />
        
        {/* Progress handle */}
        <div 
          className={`absolute top-1/2 w-6 h-6 bg-white border-3 border-blue-500 rounded-full shadow-lg transform -translate-y-1/2 -translate-x-1/2 transition-all duration-150 ${
            isDragging ? 'scale-125 ring-4 ring-blue-200' : 'group-hover:scale-110'
          }`}
          style={{ left: `${displayProgress * 100}%` }}
        />
      </div>
      
      {/* Time display */}
      <div className="flex justify-between items-center text-sm text-gray-600">
        <span className="font-mono">{minTime ? minTime.toLocaleTimeString() : '--:--'}</span>
        <span className="font-mono font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
          {displayTime ? displayTime.toLocaleTimeString() : '--:--'}
        </span>
        <span className="font-mono">{maxTime ? maxTime.toLocaleTimeString() : '--:--'}</span>
      </div>
    </div>
  );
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
    <div className="relative mb-8">
      <div
        className={`relative group transition-all duration-300 ${
          dragActive 
            ? 'scale-[1.02] shadow-xl shadow-blue-500/20' 
            : 'hover:scale-[1.01] hover:shadow-lg hover:shadow-indigo-500/10'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <div className={`backdrop-blur-sm bg-white/80 border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${
          dragActive 
            ? 'border-blue-400 bg-blue-50/50' 
            : 'border-gray-300 hover:border-indigo-400 hover:bg-white/90'
        }`}>
          
          <div className="inline-flex items-center justify-center w-16 h-16 mb-6 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full shadow-lg">
            <Upload className="text-white" size={28} />
          </div>
          
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Upload Your Journey Data
          </h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Drop your CSV file here or click to browse. Required columns: point, timestamp, id
          </p>
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-400 disabled:to-gray-500 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-200 transform hover:scale-105 disabled:scale-100 shadow-lg"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Upload size={20} />
                <span>Choose File</span>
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
    </div>
  );
};

// Simplified Filter Panel
const FilterPanel = ({ data, selectedIds, onFilterChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);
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
    <div className="mb-6 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-sm">
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50/50 transition-colors duration-200"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <Filter size={20} className="text-gray-600" />
          <h3 className="font-semibold text-gray-800">Track Filter</h3>
          <span className="text-sm text-gray-500">
            ({selectedIds.length || uniqueIds.length} of {uniqueIds.length} selected)
          </span>
        </div>
        <div className={`transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}>
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      
      {isExpanded && (
        <div className="px-4 pb-4 border-t border-gray-100">
          <div className="flex gap-2 mb-4 pt-4">
            <button
              onClick={handleSelectAll}
              className="text-sm bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              Select All
            </button>
            <button
              onClick={handleSelectNone}
              className="text-sm bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              Clear All
            </button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {uniqueIds.map((id, index) => (
              <label key={id} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded-lg cursor-pointer transition-colors duration-150">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(id)}
                  onChange={() => toggleId(id)}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <div 
                  className="w-4 h-4 rounded-full flex-shrink-0"
                  style={{ backgroundColor: generateColor(id, index) }}
                />
                <span className="text-sm text-gray-700 truncate">{id}</span>
              </label>
            ))}
          </div>
        </div>
      )}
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
  currentTime,
  minTime,
  maxTime,
  onSeek
}) => {
  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    return timestamp.toLocaleString();
  };

  const handleSkip = (direction) => {
    if (!currentTime || !minTime || !maxTime) return;
    
    const duration = maxTime - minTime;
    const skipAmount = duration * 0.1; // Skip 10% of total duration
    
    let newTime;
    if (direction === 'forward') {
      newTime = new Date(Math.min(currentTime.getTime() + skipAmount, maxTime.getTime()));
    } else {
      newTime = new Date(Math.max(currentTime.getTime() - skipAmount, minTime.getTime()));
    }
    
    onSeek(newTime);
  };
  
  return (
    <div className="mb-8 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-sm p-6">
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl shadow-lg">
            {isPlaying ? (
              <Activity size={24} className="text-white" />
            ) : (
              <Zap size={24} className="text-white" />
            )}
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">Animation Controls</h3>
            <p className="text-gray-600">Control your journey playback</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <label className="text-sm font-semibold text-gray-700">Speed:</label>
          <select
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={0.25}>0.25× Slow</option>
            <option value={0.5}>0.5× Slow</option>
            <option value={1}>1× Normal</option>
            <option value={2}>2× Fast</option>
            <option value={4}>4× Very Fast</option>
          </select>
        </div>
      </div>
      
      {/* Progress Bar */}
      <div className="mb-6">
        <ProgressBar 
          currentTime={currentTime}
          minTime={minTime}
          maxTime={maxTime}
          onSeek={onSeek}
          disabled={isPlaying}
        />
      </div>
      
      {/* Control buttons */}
      <div className="flex items-center justify-center gap-4">
        <button
          onClick={() => handleSkip('backward')}
          disabled={!currentTime}
          className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 text-gray-700 rounded-lg transition-colors duration-200"
        >
          <SkipBack size={18} />
        </button>
        
        <button
          onClick={onPlayPause}
          disabled={!currentTime}
          className="flex items-center justify-center w-14 h-14 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:from-gray-300 disabled:to-gray-400 text-white rounded-full transition-all duration-200 transform hover:scale-105 disabled:scale-100 shadow-lg"
        >
          {isPlaying ? (
            <Pause size={24} />
          ) : (
            <Play size={24} className="ml-1" />
          )}
        </button>
        
        <button
          onClick={() => handleSkip('forward')}
          disabled={!currentTime}
          className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 text-gray-700 rounded-lg transition-colors duration-200"
        >
          <SkipForward size={18} />
        </button>
        
        <div className="w-px h-8 bg-gray-300 mx-2"></div>
        
        <button
          onClick={onStop}
          disabled={!currentTime}
          className="flex items-center justify-center w-10 h-10 bg-red-100 hover:bg-red-200 disabled:bg-gray-50 disabled:text-gray-300 text-red-600 rounded-lg transition-colors duration-200"
        >
          <Square size={18} />
        </button>
        
        <button
          onClick={onReset}
          disabled={!currentTime}
          className="flex items-center justify-center w-10 h-10 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-300 text-gray-700 rounded-lg transition-colors duration-200"
        >
          <RotateCcw size={18} />
        </button>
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
            {showTrails && visiblePoints.length > 1 && (
              <Polyline
                positions={visiblePoints.map(p => [p.coordinates.lat, p.coordinates.lng])}
                color={color}
                weight={3}
                opacity={0.7}
              />
            )}
            
            {visiblePoints.map((point, pointIndex) => {
              const isCurrentPosition = pointIndex === visiblePoints.length - 1;
              
              return (
                <Marker
                  key={`${id}-${pointIndex}-${point.timestamp.getTime()}`}
                  position={[point.coordinates.lat, point.coordinates.lng]}
                  icon={L.divIcon({
                    html: isCurrentPosition 
                      ? `<div style="background: ${color}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 8px ${color}60; animation: pulse 2s infinite;"></div>`
                      : `<div style="background-color: ${color}; width: 6px; height: 6px; border-radius: 50%; border: 1px solid white; opacity: 0.6;"></div>`,
                    iconSize: isCurrentPosition ? [12, 12] : [6, 6],
                    iconAnchor: isCurrentPosition ? [6, 6] : [3, 3],
                    className: isCurrentPosition ? 'current-marker' : 'trail-marker'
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

// Main App Component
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
      setIsPlaying(false);
      setLoading(false);
    }, 500);
  }, []);

  const handleSeek = useCallback((newTime) => {
    setCurrentTime(newTime);
    setIsPlaying(false);
    startTimeRef.current = null;
    pausedTimeRef.current = null;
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
  }, [isPlaying, speed, minTime, maxTime]);
  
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      <div className="max-w-6xl mx-auto p-6">
        <header className="mb-12 text-center">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-4">
            Motion Track Studio
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            Transform your location data into stunning animated visualizations with intuitive controls and smooth playback.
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
              minTime={minTime}
              maxTime={maxTime}
              onSeek={handleSeek}
            />
            
            {/* Settings panel */}
            <div className="mb-6 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-sm p-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showTrails}
                      onChange={(e) => setShowTrails(e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Show trails</span>
                  </label>
                </div>
                
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span>{data.length.toLocaleString()} total points</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span>{[...new Set(data.map(p => p.id))].length} tracks</span>
                  </div>
                  {currentTime && (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                      <span>{data.filter(p => p.timestamp <= currentTime).length.toLocaleString()} visible</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Map container */}
            <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
              <MapContainer
                center={defaultCenter}
                zoom={13}
                style={{ height: '600px', width: '100%' }}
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
          </>
        )}
        
        {/* Empty state */}
        {data.length === 0 && !loading && (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-gray-800 mb-4">Ready to Visualize</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Upload a CSV file with your location data to create beautiful animated maps and track movements over time.
            </p>
          </div>
        )}
      </div>
      
      {/* CSS for animations */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.2); opacity: 0.8; }
        }
        .current-marker {
          animation: pulse 2s infinite;
        }
      `}</style>
    </div>
  );
};

export default MapAnimationApp;