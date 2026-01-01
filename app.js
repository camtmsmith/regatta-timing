import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Settings, Trophy, ChevronLeft, ChevronRight, Plus, Trash2, Edit2, Check, X, GripVertical } from 'lucide-react';

const RegattaTimingSystem = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [currentStation, setCurrentStation] = useState(null);
  const [regattaTime, setRegattaTime] = useState(new Date());
  
  // Setup state
  const [regattaId, setRegattaId] = useState('');
  const [regattaPassword, setRegattaPassword] = useState('');
  const [stations, setStations] = useState(['Start', '500m', '1000m', '1500m', 'Finish']);
  const [numLanes, setNumLanes] = useState(6);
  const [customLanes, setCustomLanes] = useState('');
  const [twoStepTiming, setTwoStepTiming] = useState(false);
  
  // Timing state
  const [currentRace, setCurrentRace] = useState(1);
  const [raceType, setRaceType] = useState('sprint');
  const [timingRecords, setTimingRecords] = useState([]);
  const [pendingTimes, setPendingTimes] = useState([]);
  const [editingRecord, setEditingRecord] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Update regatta time every 10ms for accuracy
  useEffect(() => {
    const timer = setInterval(() => {
      setRegattaTime(new Date());
    }, 10);
    return () => clearInterval(timer);
  }, []);

  // Format time with milliseconds
  const formatTime = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0').slice(0, 2);
    return `${hours}:${minutes}:${seconds}.${ms}`;
  };

  const formatTimeShort = (date) => {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  };

  // Record timing
  const recordTime = (lane = null) => {
    const timestamp = new Date();
    const record = {
      id: Date.now() + Math.random(),
      station: currentStation,
      race: currentRace,
      lane: lane,
      time: timestamp,
      deleted: false
    };

    if (twoStepTiming && lane === null) {
      setPendingTimes([...pendingTimes, record]);
    } else {
      setTimingRecords([record, ...timingRecords]);
      
      // Auto-increment race for sprint start with * lane
      if (currentStation === 'Start' && raceType === 'sprint' && lane === '*') {
        setCurrentRace(currentRace + 1);
      }
    }
  };

  // Assign lane to pending time
  const assignLane = (lane) => {
    if (pendingTimes.length === 0) return;
    
    const oldest = pendingTimes[0];
    const record = { ...oldest, lane };
    
    setTimingRecords([record, ...timingRecords]);
    setPendingTimes(pendingTimes.slice(1));
  };

  // Check if lane is already timed in current race
  const isLaneTimed = (lane) => {
    return timingRecords.some(r => 
      r.race === currentRace && 
      r.lane === lane && 
      r.station === currentStation &&
      !r.deleted
    );
  };

  // Get lanes array
  const getLanes = () => {
    if (raceType === 'head' && customLanes) {
      return customLanes.split(',').map(l => l.trim());
    }
    return Array.from({ length: numLanes }, (_, i) => String(i + 1));
  };

  // Update record
  const updateRecord = (id, field, value) => {
    setTimingRecords(timingRecords.map(r => 
      r.id === id ? { ...r, [field]: field === 'time' ? new Date(value) : value } : r
    ));
    setEditingRecord(null);
  };

  // Toggle delete record
  const toggleDeleteRecord = (id) => {
    setTimingRecords(timingRecords.map(r => 
      r.id === id ? { ...r, deleted: !r.deleted } : r
    ));
  };

  // Clear all results
  const clearResults = () => {
    setTimingRecords([]);
    setPendingTimes([]);
    setCurrentRace(1);
    setShowClearConfirm(false);
  };

  // Calculate results
  const calculateResults = () => {
    const results = {};
    
    timingRecords.forEach(record => {
      if (record.deleted) return;
      
      const key = `${record.race}-${record.lane}`;
      if (!results[key]) {
        results[key] = { race: record.race, lane: record.lane, times: {} };
      }
      results[key].times[record.station] = record.time;
    });

    // Calculate splits and finish times
    Object.values(results).forEach(result => {
      const stationTimes = stations.map(s => result.times[s]).filter(Boolean);
      if (stationTimes.length > 1) {
        result.splits = [];
        for (let i = 1; i < stationTimes.length; i++) {
          result.splits.push((stationTimes[i] - stationTimes[i - 1]) / 1000);
        }
        if (result.times['Start'] && result.times['Finish']) {
          result.totalTime = (result.times['Finish'] - result.times['Start']) / 1000;
        }
      }
    });

    return Object.values(results);
  };

  // Home Page
  const HomePage = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8 mt-12">
          <h1 className="text-5xl font-bold text-white mb-4">Rowing Regatta</h1>
          <h2 className="text-6xl font-mono text-yellow-300 mb-2">{formatTimeShort(regattaTime)}</h2>
          <p className="text-blue-200">Timing System</p>
        </div>

        <div className="space-y-3 mb-6">
          {stations.map(station => (
            <button
              key={station}
              onClick={() => {
                setCurrentStation(station);
                setCurrentPage('timing');
              }}
              className="w-full bg-white hover:bg-blue-50 text-blue-900 font-semibold py-4 px-6 rounded-lg shadow-lg transition-all text-xl"
            >
              {station}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setCurrentPage('setup')}
            className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <Settings size={20} />
            Setup
          </button>
          <button
            onClick={() => setCurrentPage('results')}
            className="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all flex items-center justify-center gap-2"
          >
            <Trophy size={20} />
            Results
          </button>
        </div>
      </div>
    </div>
  );

  // Setup Page
  const SetupPage = () => {
    const [newStation, setNewStation] = useState('');
    const [editStations, setEditStations] = useState([...stations]);

    const addStation = () => {
      if (newStation.trim()) {
        const index = editStations.length - 1;
        setEditStations([...editStations.slice(0, index), newStation.trim(), editStations[index]]);
        setNewStation('');
      }
    };

    const removeStation = (index) => {
      if (editStations[index] !== 'Start' && editStations[index] !== 'Finish') {
        setEditStations(editStations.filter((_, i) => i !== index));
      }
    };

    const moveStation = (index, direction) => {
      if (index === 0 || index === editStations.length - 1) return;
      const newIndex = index + direction;
      if (newIndex === 0 || newIndex === editStations.length - 1) return;
      
      const newStations = [...editStations];
      [newStations[index], newStations[newIndex]] = [newStations[newIndex], newStations[index]];
      setEditStations(newStations);
    };

    const saveSetup = () => {
      setStations(editStations);
      setCurrentPage('home');
    };

    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Regatta Setup</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Regatta ID (5 digits)</label>
                <input
                  type="text"
                  maxLength={5}
                  value={regattaId}
                  onChange={(e) => setRegattaId(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="12345"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Password (5 characters)</label>
                <input
                  type="text"
                  maxLength={5}
                  value={regattaPassword}
                  onChange={(e) => setRegattaPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="ABC12"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Number of Lanes (Sprint)</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={numLanes}
                  onChange={(e) => setNumLanes(parseInt(e.target.value) || 1)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Custom Lanes (Head Race - comma separated)</label>
                <input
                  type="text"
                  value={customLanes}
                  onChange={(e) => setCustomLanes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                  placeholder="101, 102, 103, 104"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="twoStep"
                  checked={twoStepTiming}
                  onChange={(e) => setTwoStepTiming(e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="twoStep" className="text-sm font-medium text-gray-700">
                  Enable Two-Step Timing
                </label>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Timing Stations</h3>
            
            <div className="space-y-2 mb-4">
              {editStations.map((station, index) => (
                <div key={index} className="flex items-center gap-2">
                  <button
                    onClick={() => moveStation(index, -1)}
                    disabled={index <= 1}
                    className="p-2 hover:bg-gray-100 rounded disabled:opacity-30"
                  >
                    <GripVertical size={16} />
                  </button>
                  <span className="flex-1 px-4 py-2 bg-gray-50 rounded border">
                    {station}
                  </span>
                  <button
                    onClick={() => removeStation(index)}
                    disabled={station === 'Start' || station === 'Finish'}
                    className="p-2 hover:bg-red-100 text-red-600 rounded disabled:opacity-30"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newStation}
                onChange={(e) => setNewStation(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addStation()}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="Add new station"
              />
              <button
                onClick={addStation}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus size={20} />
              </button>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <button
              onClick={() => setShowClearConfirm(true)}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg"
            >
              Clear All Results
            </button>
            
            {showClearConfirm && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-red-800 mb-3">Are you sure? This cannot be undone.</p>
                <div className="flex gap-2">
                  <button
                    onClick={clearResults}
                    className="flex-1 bg-red-600 text-white py-2 rounded hover:bg-red-700"
                  >
                    Confirm Clear
                  </button>
                  <button
                    onClick={() => setShowClearConfirm(false)}
                    className="flex-1 bg-gray-300 text-gray-800 py-2 rounded hover:bg-gray-400"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setCurrentPage('home')}
              className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-3 px-6 rounded-lg"
            >
              Cancel
            </button>
            <button
              onClick={saveSetup}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg"
            >
              Save Setup
            </button>
          </div>
        </div>
      </div>
    );
  };

  // Timing Page
  const TimingPage = () => {
    const lanes = getLanes();
    const stationRecords = timingRecords.filter(r => r.station === currentStation);

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-900 text-white p-4 shadow-lg sticky top-0 z-10">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <button
              onClick={() => setCurrentPage('home')}
              className="hover:bg-blue-800 px-4 py-2 rounded"
            >
              ← Home
            </button>
            <div className="text-center">
              <h2 className="text-2xl font-bold">{currentStation}</h2>
              <div className="text-3xl font-mono text-yellow-300">{formatTimeShort(regattaTime)}</div>
            </div>
            <button
              onClick={() => setCurrentPage('results')}
              className="hover:bg-blue-800 px-4 py-2 rounded"
            >
              Results →
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto p-4">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <div className="flex items-center justify-center gap-4 mb-6">
              <button
                onClick={() => setCurrentRace(Math.max(1, currentRace - 1))}
                className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <ChevronLeft size={24} />
              </button>
              <div className="text-center">
                <label className="block text-sm text-gray-600 mb-1">Race Number</label>
                <input
                  type="number"
                  min={1}
                  value={currentRace}
                  onChange={(e) => setCurrentRace(parseInt(e.target.value) || 1)}
                  className="text-4xl font-bold text-center w-32 border-2 border-gray-300 rounded-lg px-2"
                />
              </div>
              <button
                onClick={() => setCurrentRace(currentRace + 1)}
                className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <ChevronRight size={24} />
              </button>
            </div>

            {currentStation === 'Start' && (
              <div className="flex gap-2 justify-center mb-6">
                <button
                  onClick={() => setRaceType('sprint')}
                  className={`px-6 py-2 rounded-lg font-semibold ${
                    raceType === 'sprint'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  Sprint
                </button>
                <button
                  onClick={() => setRaceType('head')}
                  className={`px-6 py-2 rounded-lg font-semibold ${
                    raceType === 'head'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  Head Race
                </button>
              </div>
            )}

            {twoStepTiming && (
              <div className="mb-6">
                <button
                  onClick={() => recordTime(null)}
                  className="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-6 px-6 rounded-lg text-2xl mb-2"
                >
                  Add Time
                </button>
                {pendingTimes.length > 0 && (
                  <div className="text-center text-sm text-gray-600">
                    {pendingTimes.length} pending time{pendingTimes.length !== 1 ? 's' : ''}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {currentStation === 'Start' && raceType === 'sprint' ? (
                <button
                  onClick={() => recordTime('*')}
                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-8 px-4 rounded-lg text-xl"
                >
                  Start All
                </button>
              ) : (
                lanes.map(lane => (
                  <button
                    key={lane}
                    onClick={() => twoStepTiming ? assignLane(lane) : recordTime(lane)}
                    disabled={!twoStepTiming && isLaneTimed(lane)}
                    className={`font-bold py-8 px-4 rounded-lg text-xl transition-all ${
                      isLaneTimed(lane)
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : twoStepTiming && pendingTimes.length > 0
                        ? 'bg-yellow-500 hover:bg-yellow-600 text-white'
                        : 'bg-green-600 hover:bg-green-700 text-white'
                    }`}
                  >
                    {lane}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Records</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Time</th>
                    <th className="text-left p-2">Race</th>
                    <th className="text-left p-2">Lane</th>
                    <th className="text-left p-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {stationRecords.slice(0, 20).map(record => (
                    <tr
                      key={record.id}
                      className={`border-b ${record.deleted ? 'opacity-50 bg-red-50' : ''}`}
                    >
                      <td className="p-2">
                        {editingRecord === record.id ? (
                          <input
                            type="datetime-local"
                            step="0.01"
                            defaultValue={record.time.toISOString().slice(0, 23)}
                            onBlur={(e) => updateRecord(record.id, 'time', e.target.value)}
                            className="border rounded px-2 py-1"
                          />
                        ) : (
                          <span className="font-mono">{formatTime(record.time)}</span>
                        )}
                      </td>
                      <td className="p-2">
                        {editingRecord === record.id ? (
                          <input
                            type="number"
                            defaultValue={record.race}
                            onBlur={(e) => updateRecord(record.id, 'race', parseInt(e.target.value))}
                            className="border rounded px-2 py-1 w-20"
                          />
                        ) : (
                          record.race
                        )}
                      </td>
                      <td className="p-2">
                        {editingRecord === record.id ? (
                          <input
                            type="text"
                            defaultValue={record.lane}
                            onBlur={(e) => updateRecord(record.id, 'lane', e.target.value)}
                            className="border rounded px-2 py-1 w-20"
                          />
                        ) : (
                          record.lane
                        )}
                      </td>
                      <td className="p-2">
                        <div className="flex gap-2">
                          {editingRecord === record.id ? (
                            <button
                              onClick={() => setEditingRecord(null)}
                              className="p-1 text-green-600 hover:bg-green-100 rounded"
                            >
                              <Check size={16} />
                            </button>
                          ) : (
                            <button
                              onClick={() => setEditingRecord(record.id)}
                              className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                              disabled={record.deleted}
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          <button
                            onClick={() => toggleDeleteRecord(record.id)}
                            className={`p-1 rounded ${
                              record.deleted
                                ? 'text-green-600 hover:bg-green-100'
                                : 'text-red-600 hover:bg-red-100'
                            }`}
                          >
                            {record.deleted ? <Check size={16} /> : <X size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Results Page
  const ResultsPage = () => {
    const results = calculateResults();
    const groupedByRace = results.reduce((acc, r) => {
      if (!acc[r.race]) acc[r.race] = [];
      acc[r.race].push(r);
      return acc;
    }, {});

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="bg-blue-900 text-white p-4 shadow-lg">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <button
              onClick={() => setCurrentPage('home')}
              className="hover:bg-blue-800 px-4 py-2 rounded"
            >
              ← Home
            </button>
            <h2 className="text-2xl font-bold">Results</h2>
            <div className="w-20"></div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto p-4">
          {Object.keys(groupedByRace).sort((a, b) => b - a).map(raceNum => (
            <div key={raceNum} className="bg-white rounded-lg shadow-lg p-6 mb-4">
              <h3 className="text-xl font-bold text-gray-800 mb-4">Race {raceNum}</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Lane</th>
                      {stations.map(station => (
                        <th key={station} className="text-left p-2">{station}</th>
                      ))}
                      <th className="text-left p-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupedByRace[raceNum]
                      .sort((a, b) => (a.totalTime || Infinity) - (b.totalTime || Infinity))
                      .map(result => (
                        <tr key={`${result.race}-${result.lane}`} className="border-b">
                          <td className="p-2 font-semibold">{result.lane}</td>
                          {stations.map(station => (
                            <td key={station} className="p-2 font-mono text-xs">
                              {result.times[station] ? formatTime(result.times[station]) : '-'}
                            </td>
                          ))}
                          <td className="p-2 font-mono font-bold">
                            {result.totalTime ? `${result.totalTime.toFixed(2)}s` : '-'}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <>
      {currentPage === 'home' && <HomePage />}
      {currentPage === 'setup' && <SetupPage />}
      {currentPage === 'timing' && <TimingPage />}
      {currentPage === 'results' && <ResultsPage />}
    </>
  );
};

export default RegattaTimingSystem;
