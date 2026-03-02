import React from 'react';
import { Question } from '../types';

interface QuestionModalProps {
  isOpen: boolean;
  question: Question | null;
  onAnswer: (isCorrect: boolean) => void;
}

const QuestionModal: React.FC<QuestionModalProps> = ({ isOpen, question, onAnswer }) => {
  if (!isOpen || !question) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.3)] w-full max-w-4xl overflow-hidden transform transition-all scale-100 flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-blue-600 p-6 border-b-4 border-blue-800">
          <h2 className="text-3xl font-extrabold text-white text-center uppercase tracking-wider drop-shadow-md">
            Câu Hỏi Số {question.id}
          </h2>
        </div>
        
        {/* Body */}
        <div className="p-6 md:p-10 text-center bg-blue-50 flex-grow flex items-center justify-center overflow-y-auto">
          <p className="text-2xl md:text-3xl font-bold text-gray-800 leading-relaxed">
            {question.text || "Câu hỏi chưa được thiết lập?"}
          </p>
        </div>

        {/* Footer / Actions - Multiple Choice Grid */}
        <div className="p-6 bg-white border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {question.options.map((option, index) => (
              <button
                key={index}
                onClick={() => onAnswer(index === question.correctAnswer)}
                className="group relative px-6 py-4 bg-gray-100 rounded-2xl border-2 border-gray-300 shadow-sm hover:bg-blue-500 hover:border-blue-600 hover:text-white hover:shadow-lg active:scale-95 transition-all text-left flex items-start"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-300 text-gray-700 group-hover:bg-white group-hover:text-blue-600 font-bold flex items-center justify-center mr-3 transition-colors">
                  {String.fromCharCode(65 + index)}
                </div>
                <span className="text-lg md:text-xl font-semibold leading-tight">
                  {option}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuestionModal;