import React, { useState, useEffect, useRef } from 'react';
import { Clock, Settings, BarChart3, Plus, Trash2, ChevronLeft, ChevronRight, Edit2, Check, X, Copy, Clipboard } from 'lucide-react';

const RegattaTimingApp = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [regattaId, setRegattaId] = useState('');
  const [password, setPassword] = useState('');
  const [stations, setStations] = useState(['start', '500', '1000', '1500', 'finish']);
  const [numLanes, setNumLanes] = useState(6);
  const [customLanes, setCustomLanes] = useState('');
  const [twoStepTiming, setTwoStepTiming] = useState(false);
  const [timingRecords, setTimingRecords] = useState([]);
  const [currentStation, setCurrentStation] = useState('');
  const [currentRace, setCurrentRace] = useState(1);
  const [raceType, setRaceType] = useState('sprint');
  const [pendingTimes, setPendingTimes] = useState([]);
  const [copiedTime, setCopiedTime] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);
  const [officialRaces, setOfficialRaces] = useState(new Set());
  const [syncQueue, setSyncQueue] = useState([]);
  const [contextMenu, setContextMenu] = useState(null);

  useEffect(() => {
    loadFromStorage();
  }, []);

  useEffect(() => {
    saveToStorage();
  }, [regattaId, password, stations, numLanes, customLanes, twoStepTiming, timingRecords, officialRaces]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 10);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (syncQueue.length > 0 && navigator.onLine) {
      processSyncQueue();
    }
  }, [syncQueue]);

  const loadFromStorage = async () => {
    try {
      const setup = await window.storage.get('regatta-setup');
      if (setup) {
        const data = JSON.parse(setup.value);
        setRegattaId(data.regattaId || '');
        setPassword(data.password || '');
        setStations(data.stations || ['start', '500', '1000', '1500', 'finish']);
        setNumLanes(data.numLanes || 6);
        setCustomLanes(data.customLanes || '');
        setTwoStepTiming(data.twoStepTiming || false);
      }

      const records = await window.storage.get('timing-records');
      if (records) {
        setTimingRecords(JSON.parse(records.value));
      }

      const official = await window.storage.get('official-races');
      if (official) {
        setOfficialRaces(new Set(JSON.parse(official.value)));
      }

      const queue = await window.storage.get('sync-queue');
      if (queue) {
        setSyncQueue(JSON.parse(queue.value));
      }
    } catch (error) {
      console.log('No stored data found');
    }
  };

  const saveToStorage = async () => {
    try {
      await window.storage.set('regatta-setup', JSON.stringify({
        regattaId, password, stations, numLanes, customLanes, twoStepTiming
      }));
      await window.storage.set('timing-records', JSON.stringify(timingRecords));
      await window.storage.set('official-races', JSON.stringify([...officialRaces]));
      await window.storage.set('sync-queue', JSON.stringify(syncQueue));
    } catch (error) {
      console.error('Storage error:', error);
    }
  };

  const formatTime = (date) => {
    const h = String(date.getHours()).padStart(2, '0');
    const m = String(date.getMinutes()).padStart(2, '0');
    const s = String(date.getSeconds()).padStart(2, '0');
    const ms = String(date.getMilliseconds()).padStart(3, '0').substring(0, 2);
    return `${h}:${m}:${s}.${ms}`;
  };

  const formatDisplayTime = (isoString) => {
    const date = new Date(isoString);
    return formatTime(date);
  };

  const addStation = () => {
    const newStation = prompt('Enter station name:');
    if (newStation) {
      const newStations = [...stations];
      newStations.splice(stations.length - 1, 0, newStation);
      setStations(newStations);
    }
  };

  const deleteStation = (index) => {
    if (stations[index] === 'start' || stations[index] === 'finish') {
      alert('Cannot delete start or finish stations');
      return;
    }
    setStations(stations.filter((_, i) => i !== index));
  };

  const moveStation = (index, direction) => {
    if (index === 0 || index === stations.length - 1) return;
    const newStations = [...stations];
    const newIndex = index + direction;
    if (newIndex > 0 && newIndex < stations.length - 1) {
      [newStations[index], newStations[newIndex]] = [newStations[newIndex], newStations[index]];
      setStations(newStations);
    }
  };

  const recordTime = async (lane) => {
    const timestamp = new Date().toISOString();
    const record = {
      id: Date.now(),
      raceNum: currentRace.toString(),
      boatNum: lane,
      location: currentStation,
      time: timestamp,
      deleted: false
    };

    const newRecords = [...timingRecords, record];
    setTimingRecords(newRecords);

    const syncData = {
      regattaId: parseInt(regattaId),
      password: password,
      timing_data: [{
        raceNum: record.raceNum,
        boatNum: record.boatNum,
        location: record.location,
        transponderId: 'xxxx',
        time: new Date(record.time).toISOString().replace('T', ' ').substring(0, 23)
      }]
    };

    const newQueue = [...syncQueue, syncData];
    setSyncQueue(newQueue);

    if (currentStation === 'start' && raceType === 'sprint' && lane === '*') {
      setCurrentRace(currentRace + 1);
    }
  };

  const recordPendingTime = () => {
    const timestamp = new Date().toISOString();
    setPendingTimes([...pendingTimes, { time: timestamp, id: Date.now() }]);
  };

  const assignLaneToTime = (lane) => {
    if (pendingTimes.length === 0) return;
    const oldest = pendingTimes[0];
    recordTimeWithValue(lane, oldest.time);
    setPendingTimes(pendingTimes.slice(1));
  };

  const recordTimeWithValue = (lane, timestamp) => {
    const record = {
      id: Date.now(),
      raceNum: currentRace.toString(),
      boatNum: lane,
      location: currentStation,
      time: timestamp,
      deleted: false
    };

    const newRecords = [...timingRecords, record];
    setTimingRecords(newRecords);

    const syncData = {
      regattaId: parseInt(regattaId),
      password: password,
      timing_data: [{
        raceNum: record.raceNum,
        boatNum: record.boatNum,
        location: record.location,
        transponderId: 'xxxx',
        time: new Date(record.time).toISOString().replace('T', ' ').substring(0, 23)
      }]
    };

    setSyncQueue([...syncQueue, syncData]);
  };

  const processSyncQueue = async () => {
    if (syncQueue.length === 0) return;

    const item = syncQueue[0];
    try {
      const response = await fetch('https://timing.rowingmanager.com/timing/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item)
      });

      if (response.ok) {
        setSyncQueue(syncQueue.slice(1));
      }
    } catch (error) {
      console.error('Sync failed:', error);
    }
  };

  const getLanesForRace = () => {
    if (raceType === 'head' || customLanes) {
      return customLanes.split(',').map(l => l.trim()).filter(l => l);
    }
    return Array.from({ length: numLanes }, (_, i) => (i + 1).toString());
  };

  const isLaneRecorded = (lane) => {
    return timingRecords.some(r => 
      r.raceNum === currentRace.toString() && 
      r.boatNum === lane && 
      r.location === currentStation &&
      !r.deleted
    );
  };

  const deleteRecord = (id) => {
    setTimingRecords(timingRecords.map(r => 
      r.id === id ? { ...r, deleted: true } : r
    ));
  };

  const undeleteRecord = (id) => {
    setTimingRecords(timingRecords.map(r => 
      r.id === id ? { ...r, deleted: false } : r
    ));
  };

  const updateRecord = (id, field, value) => {
    setTimingRecords(timingRecords.map(r => 
      r.id === id ? { ...r, [field]: value } : r
    ));
    setEditingRecord(null);
  };

  const handleContextMenu = (e, time) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, time });
  };

  const copyTime = (time) => {
    setCopiedTime(time);
    setContextMenu(null);
  };

  const pasteTime = (raceNum, boatNum, location) => {
    if (!copiedTime) return;
    
    const existingRecords = timingRecords.filter(r => 
      r.raceNum === raceNum && r.boatNum === boatNum && r.location === location && !r.deleted
    );
    
    existingRecords.forEach(r => deleteRecord(r.id));
    
    const record = {
      id: Date.now(),
      raceNum,
      boatNum,
      location,
      time: copiedTime,
      deleted: false
    };
    
    setTimingRecords([...timingRecords, record]);
    setContextMenu(null);
  };

  const calculateResults = () => {
    const races = {};
    
    timingRecords.filter(r => !r.deleted).forEach(record => {
      if (!races[record.raceNum]) {
        races[record.raceNum] = {};
      }
      if (!races[record.raceNum][record.boatNum]) {
        races[record.raceNum][record.boatNum] = {};
      }
      
      if (!races[record.raceNum][record.boatNum][record.location]) {
        races[record.raceNum][record.boatNum][record.location] = record.time;
      } else {
        const existing = new Date(races[record.raceNum][record.boatNum][record.location]);
        const current = new Date(record.time);
        if (current > existing) {
          races[record.raceNum][record.boatNum][record.location] = record.time;
        }
      }
    });

    const results = [];
    Object.keys(races).forEach(raceNum => {
      const raceData = races[raceNum];
      const raceResults = [];
      const isSprintRace = raceData['*'] !== undefined;

      Object.keys(raceData).forEach(boatNum => {
        if (boatNum === '*') return;
        
        const boat = raceData[boatNum];
        const startTime = boat['start'] || (raceData['*'] && raceData['*']['start']);
        
        const hasOtherStations = stations.some(s => s !== 'start' && boat[s]);
        if (isSprintRace && !hasOtherStations) return;

        const result = { raceNum, boatNum, times: {} };
        
        stations.forEach(station => {
          if (boat[station]) {
            result.times[station] = boat[station];
          }
        });

        if (startTime && boat['finish']) {
          const start = new Date(startTime);
          const finish = new Date(boat['finish']);
          result.elapsed = (finish - start) / 1000;
        }

        raceResults.push(result);
      });

      raceResults.sort((a, b) => (a.elapsed || 999999) - (b.elapsed || 999999));
      
      let place = 1;
      raceResults.forEach((result, index) => {
        if (result.elapsed) {
          result.place = place++;
          if (index > 0 && raceResults[index - 1].elapsed) {
            result.margin = (result.elapsed - raceResults[index - 1].elapsed).toFixed(2);
          }
        }
      });

      results.push({ raceNum, boats: raceResults });
    });

    return results.sort((a, b) => parseInt(a.raceNum) - parseInt(b.raceNum));
  };

  const clearResults = () => {
    if (confirm('Are you sure you want to clear all results? This cannot be undone.')) {
      setTimingRecords([]);
      setSyncQueue([]);
      setOfficialRaces(new Set());
    }
  };

  const toggleOfficial = (raceNum) => {
    const newOfficial = new Set(officialRaces);
    if (newOfficial.has(raceNum)) {
      newOfficial.delete(raceNum);
    } else {
      newOfficial.add(raceNum);
    }
    setOfficialRaces(newOfficial);
  };

  const exportRace = (race) => {
    const startTime = race.boats[0]?.times?.start;
    if (!startTime) return;

    const startDate = new Date(startTime);
    const timeStr = `${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}`;
    
    let content = `"STARTTIME","${timeStr}"\n`;
    content += `"RESULT","LANE","PLACE","TIME"\n`;

    race.boats.forEach(boat => {
      const lane = boat.boatNum;
      const place = boat.place || 0;
      let time = '';
      
      if (boat.elapsed) {
        const mins = Math.floor(boat.elapsed / 60);
        const secs = (boat.elapsed % 60).toFixed(2);
        time = `${String(mins).padStart(2, '0')}:${String(secs).padStart(5, '0')}`;
      } else {
        time = 'DNS';
      }

      content += `"RESULT","${lane}","${place}","${time}"\n`;
    });

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `race_${race.raceNum}_results.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderHome = () => (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-center mb-6">Regatta Timing System</h1>
      <div className="text-4xl font-mono text-center mb-8 bg-gray-100 p-4 rounded">
        {formatTime(currentTime)}
      </div>
      
      <div className="space-y-3 mb-6">
        {stations.map(station => (
          <button
            key={station}
            onClick={() => {
              setCurrentStation(station);
              setCurrentPage('timing');
            }}
            className="w-full p-4 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-xl font-semibold"
          >
            {station.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => setCurrentPage('setup')}
          className="p-4 bg-gray-500 text-white rounded-lg hover:bg-gray-600 flex items-center justify-center gap-2"
        >
          <Settings size={20} />
          Setup
        </button>
        <button
          onClick={() => setCurrentPage('results')}
          className="p-4 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center justify-center gap-2"
        >
          <BarChart3 size={20} />
          Results
        </button>
      </div>
    </div>
  );

  const renderSetup = () => (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Setup</h1>
      
      <div className="space-y-4 mb-6">
        <div>
          <label className="block font-semibold mb-1">Regatta ID (5 digits)</label>
          <input
            type="number"
            value={regattaId}
            onChange={(e) => setRegattaId(e.target.value.slice(0, 5))}
            className="w-full p-2 border rounded"
            maxLength={5}
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Password (5 alphanumeric)</label>
          <input
            type="text"
            value={password}
            onChange={(e) => setPassword(e.target.value.slice(0, 5))}
            className="w-full p-2 border rounded"
            maxLength={5}
          />
        </div>

        <div>
          <label className="block font-semibold mb-2">Timing Stations</label>
          <div className="space-y-2">
            {stations.map((station, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="text"
                  value={station}
                  onChange={(e) => {
                    const newStations = [...stations];
                    newStations[index] = e.target.value;
                    setStations(newStations);
                  }}
                  disabled={station === 'start' || station === 'finish'}
                  className="flex-1 p-2 border rounded"
                />
                {index > 0 && index < stations.length - 1 && (
                  <>
                    <button onClick={() => moveStation(index, -1)} className="p-2 bg-gray-300 rounded">?</button>
                    <button onClick={() => moveStation(index, 1)} className="p-2 bg-gray-300 rounded">?</button>
                    <button onClick={() => deleteStation(index)} className="p-2 bg-red-500 text-white rounded">
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
          <button onClick={addStation} className="mt-2 p-2 bg-blue-500 text-white rounded flex items-center gap-2">
            <Plus size={16} /> Add Station
          </button>
        </div>

        <div>
          <label className="block font-semibold mb-1">Number of Lanes (Sprint)</label>
          <input
            type="number"
            value={numLanes}
            onChange={(e) => setNumLanes(parseInt(e.target.value) || 6)}
            className="w-full p-2 border rounded"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Custom Lane Numbers (Head, comma-separated)</label>
          <input
            type="text"
            value={customLanes}
            onChange={(e) => setCustomLanes(e.target.value)}
            placeholder="e.g., 101,102,103"
            className="w-full p-2 border rounded"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={twoStepTiming}
            onChange={(e) => setTwoStepTiming(e.target.checked)}
            className="w-5 h-5"
          />
          <label className="font-semibold">Two-Step Timing</label>
        </div>

        <button
          onClick={clearResults}
          className="w-full p-3 bg-red-500 text-white rounded hover:bg-red-600 font-semibold"
        >
          Clear All Results
        </button>
      </div>

      <button
        onClick={() => setCurrentPage('home')}
        className="w-full p-3 bg-gray-500 text-white rounded hover:bg-gray-600"
      >
        Back to Home
      </button>
    </div>
  );

  const renderTiming = () => {
    const recentRecords = timingRecords
      .filter(r => r.location === currentStation)
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 20);

    return (
      <div className="p-4 max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-4 bg-gray-100 p-3 rounded">
          <button onClick={() => setCurrentPage('home')} className="text-blue-500 font-semibold">
            ? Home
          </button>
          <h2 className="text-xl font-bold">{currentStation.toUpperCase()}</h2>
          <button onClick={() => setCurrentPage('results')} className="text-green-500 font-semibold">
            Results
          </button>
        </div>

        <div className="text-3xl font-mono text-center mb-4 bg-gray-100 p-3 rounded">
          {formatTime(currentTime)}
        </div>

        <div className="flex items-center justify-center gap-3 mb-4">
          <button onClick={() => setCurrentRace(Math.max(1, currentRace - 1))} className="p-2 bg-gray-300 rounded">
            <ChevronLeft />
          </button>
          <div className="flex items-center gap-2">
            <span className="font-semibold">Race:</span>
            <input
              type="number"
              value={currentRace}
              onChange={(e) => setCurrentRace(parseInt(e.target.value) || 1)}
              className="w-20 p-2 border rounded text-center text-xl font-bold"
            />
          </div>
          <button onClick={() => setCurrentRace(currentRace + 1)} className="p-2 bg-gray-300 rounded">
            <ChevronRight />
          </button>
        </div>

        {currentStation === 'start' && (
          <div className="flex justify-center gap-3 mb-4">
            <button
              onClick={() => setRaceType('sprint')}
              className={`px-4 py-2 rounded ${raceType === 'sprint' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
            >
              Sprint
            </button>
            <button
              onClick={() => setRaceType('head')}
              className={`px-4 py-2 rounded ${raceType === 'head' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
            >
              Head
            </button>
          </div>
        )}

        {twoStepTiming && (
          <div className="mb-4">
            <button
              onClick={recordPendingTime}
              className="w-full p-4 bg-purple-500 text-white rounded-lg hover:bg-purple-600 text-xl font-semibold"
            >
              Add Time
            </button>
            {pendingTimes.length > 0 && (
              <div className="mt-2 p-2 bg-yellow-100 rounded">
                <p className="font-semibold">Pending times: {pendingTimes.length}</p>
                <p className="text-sm">Oldest: {formatDisplayTime(pendingTimes[0].time)}</p>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 mb-6">
          {currentStation === 'start' && raceType === 'sprint' ? (
            <button
              onClick={() => recordTime('*')}
              className="col-span-3 p-4 bg-green-500 text-white rounded-lg hover:bg-green-600 text-xl font-bold"
            >
              START ALL
            </button>
          ) : (
            getLanesForRace().map(lane => (
              <button
                key={lane}
                onClick={() => twoStepTiming ? assignLaneToTime(lane) : recordTime(lane)}
                disabled={!twoStepTiming && isLaneRecorded(lane)}
                className={`p-4 rounded-lg text-xl font-bold ${
                  isLaneRecorded(lane)
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-green-500 text-white hover:bg-green-600'
                }`}
              >
                {lane}
              </button>
            ))
          )}
        </div>

        <div>
          <h3 className="font-bold text-lg mb-2">Recent Records</h3>
          <div className="space-y-1 max-h-96 overflow-y-auto">
            {recentRecords.map(record => (
              <div
                key={record.id}
                className={`p-2 border rounded flex justify-between items-center ${
                  record.deleted ? 'bg-red-100 opacity-50' : 'bg-white'
                }`}
              >
                {editingRecord === record.id ? (
                  <div className="flex gap-2 flex-1">
                    <input
                      type="number"
                      defaultValue={record.raceNum}
                      className="w-16 p-1 border rounded"
                      onBlur={(e) => updateRecord(record.id, 'raceNum', e.target.value)}
                    />
                    <input
                      type="text"
                      defaultValue={record.boatNum}
                      className="w-16 p-1 border rounded"
                      onBlur={(e) => updateRecord(record.id, 'boatNum', e.target.value)}
                    />
                    <span className="text-sm">{formatDisplayTime(record.time)}</span>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <span className="font-semibold">R{record.raceNum}</span>
                    <span>L{record.boatNum}</span>
                    <span className="font-mono text-sm">{formatDisplayTime(record.time)}</span>
                  </div>
                )}
                <div className="flex gap-1">
                  {!record.deleted && (
                    <button
                      onClick={() => setEditingRecord(record.id)}
                      className="p-1 text-blue-500"
                    >
                      <Edit2 size={16} />
                    </button>
                  )}
                  {record.deleted ? (
                    <button
                      onClick={() => undeleteRecord(record.id)}
                      className="p-1 text-green-500"
                    >
                      <Check size={16} />
                    </button>
                  ) : (
                    <button
                      onClick={() => deleteRecord(record.id)}
                      className="p-1 text-red-500"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    const results = calculateResults();

    return (
      <div className="p-4 max-w-6xl mx-auto" onClick={() => setContextMenu(null)}>
        <div className="flex justify-between items-center mb-4">
          <button onClick={() => setCurrentPage('home')} className="text-blue-500 font-semibold">
            ? Home
          </button>
          <h2 className="text-2xl font-bold">Results</h2>
          <div className="w-20"></div>
        </div>

        <div className="space-y-6">
          {results.map(race => (
            <div key={race.raceNum} className="border rounded-lg p-4 bg-white">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-xl font-bold">Race {race.raceNum}</h3>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={officialRaces.has(race.raceNum)}
                      onChange={() => toggleOfficial(race.raceNum)}
                      className="w-5 h-5"
                    />
                    <span className="font-semibold">Official</span>
                  </label>
                  {officialRaces.has(race.raceNum) && (
                    <button
                      onClick={() => exportRace(race)}
                      className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Export
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="p-2 text-left">Lane</th>
                      <th className="p-2 text-left">Place</th>
                      {stations.map(station => (
                        <th key={station} className="p-2 text-left">{station}</th>
                      ))}
                      <th className="p-2 text-left">Time</th>
                      <th className="p-2 text-left">Margin</th>
                    </tr>
                  </thead>
                  <tbody>
                    {race.boats.map(boat => (
                      <tr key={boat.boatNum} className="border-t">
                        <td className="p-2 font-semibold">{boat.boatNum}</td>
                        <td className="p-2">{boat.place || '-'}</td>
                        {stations.map(station => (
                          <td 
                            key={station} 
                            className="p-2 font-mono text-xs cursor-pointer hover:bg-blue-50"
                            onContextMenu={(e) => boat.times[station] && handleContextMenu(e, boat.times[station])}
                            onClick={() => copiedTime && pasteTime(race.raceNum, boat.boatNum, station)}
                          >
                            {boat.times[station] ? formatDisplayTime(boat.times[station]) : '-'}
                          </td>
                        ))}
                        <td className="p-2 font-bold">
                          {boat.elapsed ? `${Math.floor(boat.elapsed / 60)}:${(boat.elapsed % 60).toFixed(2).padStart(5, '0')}` : '-'}
                        </td>
                        <td className="p-2">{boat.margin ? `+${boat.margin}` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>

        {results.length === 0 && (
          <div className="text-center text-gray-500 mt-8">
            <p className="text-xl">No results recorded yet</p>
            <p className="mt-2">Start timing races to see results here</p>
          </div>
        )}

        {contextMenu && (
          <div
            className="fixed bg-white border shadow-lg rounded p-2 z-50"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              onClick={() => copyTime(contextMenu.time)}
              className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 w-full text-left rounded"
            >
              <Copy size={16} />
              Copy
              <span className="ml-2 text-xs font-mono">{formatDisplayTime(contextMenu.time)}</span>
            </button>
            {copiedTime && (
              <button
                onClick={() => setContextMenu(null)}
                className="flex items-center gap-2 px-3 py-2 hover:bg-gray-100 w-full text-left rounded mt-1"
              >
                <Clipboard size={16} />
                Paste
                <span className="ml-2 text-xs font-mono">{formatDisplayTime(copiedTime)}</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {currentPage === 'home' && renderHome()}
      {currentPage === 'setup' && renderSetup()}
      {currentPage === 'timing' && renderTiming()}
      {currentPage === 'results' && renderResults()}
    </div>
  );
};

export default RegattaTimingApp;