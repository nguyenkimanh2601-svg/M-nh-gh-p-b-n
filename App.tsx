import React, { useState, useRef } from 'react';
import { Question, SoundType } from './types';
import SettingsModal from './components/SettingsModal';
import QuestionModal from './components/QuestionModal';
import Confetti from './components/Confetti';
import { playSound } from './utils/sound';

// Icons
import { Cog6ToothIcon, ArrowPathIcon, SpeakerWaveIcon, SpeakerXMarkIcon, PhotoIcon, PuzzlePieceIcon } from '@heroicons/react/24/solid';

const DEFAULT_IMAGE = "https://picsum.photos/1920/1080?blur=2";

const App: React.FC = () => {
  // --- State ---
  const [image, setImage] = useState<string>(DEFAULT_IMAGE);
  const [gridDims, setGridDims] = useState({ rows: 2, cols: 2 });
  
  // Default Initial Questions (Multiple Choice)
  const [questions, setQuestions] = useState<Question[]>([
    { id: 1, text: "Con vật nào sau đây được gọi là 'Chúa sơn lâm'?", options: ["Con Hổ", "Con Voi", "Con Sư Tử", "Con Báo"], correctAnswer: 0 },
    { id: 2, text: "Thủ đô của Việt Nam là gì?", options: ["TP. Hồ Chí Minh", "Đà Nẵng", "Hà Nội", "Huế"], correctAnswer: 2 },
    { id: 3, text: "2 + 2 bằng mấy?", options: ["3", "4", "5", "6"], correctAnswer: 1 },
    { id: 4, text: "Màu nào là màu nóng?", options: ["Xanh dương", "Xanh lá", "Tím", "Đỏ"], correctAnswer: 3 },
  ]);

  // False = closed (visible piece), True = open (hidden piece)
  const [piecesOpen, setPiecesOpen] = useState<boolean[]>(Array(4).fill(false));
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);
  
  // Game Play State
  const [activePieceIndex, setActivePieceIndex] = useState<number | null>(null);
  const [showQuestion, setShowQuestion] = useState<boolean>(false);
  const [gameWon, setGameWon] = useState<boolean>(false);
  const [shakingPiece, setShakingPiece] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Handlers ---

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImage(event.target.result as string);
          handleReset(); // Reset game when new image is loaded
          playSound(SoundType.CLICK, isMuted);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReset = () => {
    setPiecesOpen(Array(gridDims.rows * gridDims.cols).fill(false));
    setGameWon(false);
    setActivePieceIndex(null);
    setShowQuestion(false);
    playSound(SoundType.CLICK, isMuted);
  };

  const handleSaveSettings = (newQuestions: Question[], newRows: number, newCols: number) => {
    setQuestions(newQuestions);
    setGridDims({ rows: newRows, cols: newCols });
    // Reset game state with new grid size
    setPiecesOpen(Array(newRows * newCols).fill(false));
    setGameWon(false);
    setActivePieceIndex(null);
    setShowQuestion(false);
    playSound(SoundType.CLICK, isMuted);
  };

  const toggleMute = () => setIsMuted(!isMuted);

  const handlePieceClick = (index: number) => {
    if (gameWon || piecesOpen[index]) return; // Cannot click open pieces or if won
    setActivePieceIndex(index);
    setShowQuestion(true);
    playSound(SoundType.CLICK, isMuted);
  };

  const handleAnswer = (isCorrect: boolean) => {
    if (activePieceIndex === null) return;

    if (isCorrect) {
      playSound(SoundType.CORRECT, isMuted);
      const newPieces = [...piecesOpen];
      newPieces[activePieceIndex] = true;
      setPiecesOpen(newPieces);
      setShowQuestion(false);

      if (newPieces.every(p => p === true)) {
        setTimeout(() => {
          setGameWon(true);
          playSound(SoundType.WIN, isMuted);
        }, 500);
      }
    } else {
      playSound(SoundType.WRONG, isMuted);
      setShowQuestion(false);
      setShakingPiece(activePieceIndex);
      setTimeout(() => setShakingPiece(null), 500);
    }
  };

  const getTileColor = (index: number) => {
    const colors = [
      'bg-red-500 hover:bg-red-400 border-red-700',
      'bg-green-500 hover:bg-green-400 border-green-700',
      'bg-blue-500 hover:bg-blue-400 border-blue-700',
      'bg-yellow-500 hover:bg-yellow-400 border-yellow-700',
      'bg-purple-500 hover:bg-purple-400 border-purple-700',
      'bg-pink-500 hover:bg-pink-400 border-pink-700',
      'bg-indigo-500 hover:bg-indigo-400 border-indigo-700',
      'bg-orange-500 hover:bg-orange-400 border-orange-700',
    ];
    return colors[index % colors.length];
  };

  // Determine font size based on grid density
  const totalPieces = gridDims.rows * gridDims.cols;
  const numberTextSize = totalPieces <= 4 ? "text-6xl md:text-9xl" : 
                         totalPieces <= 9 ? "text-4xl md:text-7xl" : 
                         "text-2xl md:text-5xl";

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden text-gray-800 bg-slate-800">
      
      {gameWon && <Confetti />}

      <header className="bg-white/90 backdrop-blur shadow-md px-4 py-3 flex flex-col md:flex-row justify-between items-center z-40 sticky top-0">
        <div className="flex items-center space-x-3 mb-2 md:mb-0">
          <div className="bg-orange-500 p-2 rounded-xl shadow-lg transform -rotate-6">
            <PuzzlePieceIcon className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-blue-600 tracking-tight">
            MẢNH GHÉP <span className="text-orange-500">BÍ ẨN</span>
          </h1>
        </div>

        <div className="flex space-x-2 md:space-x-4">
          <input type="file" ref={fileInputRef} onChange={handleUploadImage} accept="image/*" className="hidden" />
          
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 transition font-bold"
            title="Tải ảnh bí mật"
          >
            <PhotoIcon className="h-5 w-5 md:mr-2" />
            <span className="hidden md:inline">Tải Ảnh</span>
          </button>

          <button 
            onClick={() => setShowSettings(true)}
            className="flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition font-bold"
            title="Cài đặt câu hỏi và lưới"
          >
            <Cog6ToothIcon className="h-5 w-5 md:mr-2" />
            <span className="hidden md:inline">Cài Đặt</span>
          </button>

          <button 
            onClick={handleReset}
            className="flex items-center px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition font-bold"
            title="Chơi lại"
          >
            <ArrowPathIcon className="h-5 w-5 md:mr-2" />
            <span className="hidden md:inline">Reset</span>
          </button>

          <button 
            onClick={toggleMute}
            className={`p-2 rounded-lg transition ${isMuted ? 'bg-red-100 text-red-500' : 'bg-green-100 text-green-600'}`}
          >
            {isMuted ? <SpeakerXMarkIcon className="h-6 w-6" /> : <SpeakerWaveIcon className="h-6 w-6" />}
          </button>
        </div>
      </header>

      <main className="flex-grow flex items-center justify-center p-4 md:p-8 relative">
        <div className={`relative w-full max-w-6xl aspect-video bg-gray-900 rounded-3xl overflow-hidden shadow-[0_35px_60px_-15px_rgba(0,0,0,0.5)] border-8 border-gray-800 transition-all duration-1000 ${gameWon ? 'scale-105 ring-8 ring-yellow-400' : ''}`}>
          
          <img src={image} alt="Secret" className="absolute inset-0 w-full h-full object-cover z-0" />

          {gameWon && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/30 animate-fadeIn">
              <h2 className="text-4xl md:text-6xl font-black text-white text-center drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] animate-bounce mb-8 p-4">
                CHÚC MỪNG BẠN!
                <br/>
                <span className="text-yellow-400 text-3xl md:text-5xl">BÍ MẬT ĐÃ ĐƯỢC MỞ</span>
              </h2>
            </div>
          )}

          {/* Dynamic Grid Layout */}
          <div 
            className="absolute inset-0 z-10 grid w-full h-full"
            style={{
              gridTemplateColumns: `repeat(${gridDims.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${gridDims.rows}, minmax(0, 1fr))`
            }}
          >
            {questions.slice(0, totalPieces).map((q, index) => (
              <div 
                key={q.id} // Use q.id or index, ensure questions length >= pieces
                onClick={() => handlePieceClick(index)}
                className={`
                  relative flex items-center justify-center cursor-pointer
                  transition-all duration-700 ease-in-out transform
                  ${piecesOpen[index] ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-100 scale-100 hover:brightness-110'}
                  ${shakingPiece === index ? 'animate-shake' : ''}
                `}
              >
                {!piecesOpen[index] && (
                  <div className={`
                    w-full h-full flex items-center justify-center
                    ${getTileColor(index)}
                    border-b-[4px] border-r-[4px] md:border-b-[8px] md:border-r-[8px] 
                    active:border-b-0 active:border-r-0 active:translate-y-1 active:translate-x-1
                  `}>
                    <span className={`${numberTextSize} font-black text-white drop-shadow-md select-none`}>
                      {index + 1}
                    </span>
                    {totalPieces <= 12 && (
                      <div className="absolute top-2 right-2 opacity-50 hidden md:block">
                         <PuzzlePieceIcon className="h-8 w-8 text-white/40" />
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </main>

      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        questions={questions}
        rows={gridDims.rows}
        cols={gridDims.cols}
        onSave={handleSaveSettings}
      />

      <QuestionModal
        isOpen={showQuestion}
        question={activePieceIndex !== null ? questions[activePieceIndex] : null}
        onAnswer={handleAnswer}
      />

      <footer className="absolute bottom-2 w-full text-center text-white/30 text-xs pointer-events-none">
        Mảnh Ghép Bí Ẩn v1.1
      </footer>
    </div>
  );
};

export default App;