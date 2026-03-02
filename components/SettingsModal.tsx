import React, { useState, useRef, useEffect } from 'react';
import { Question } from '../types';
import { ArrowUpTrayIcon, ClipboardDocumentListIcon, CheckCircleIcon, TableCellsIcon } from '@heroicons/react/24/solid';
// @ts-ignore
import readXlsxFile from 'read-excel-file';
// @ts-ignore
import * as mammoth from 'mammoth';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  questions: Question[];
  rows: number;
  cols: number;
  onSave: (newQuestions: Question[], newRows: number, newCols: number) => void;
}

const GRID_PRESETS = [
  { r: 2, c: 2, label: "2 x 2 (4 Mảnh)" },
  { r: 2, c: 3, label: "2 x 3 (6 Mảnh)" },
  { r: 2, c: 4, label: "2 x 4 (8 Mảnh)" },
  { r: 3, c: 3, label: "3 x 3 (9 Mảnh)" },
  { r: 3, c: 4, label: "3 x 4 (12 Mảnh)" },
  { r: 3, c: 5, label: "3 x 5 (15 Mảnh)" },
  { r: 4, c: 4, label: "4 x 4 (16 Mảnh)" },
  { r: 4, c: 5, label: "4 x 5 (20 Mảnh)" },
];

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, questions, rows, cols, onSave }) => {
  const [tempQuestions, setTempQuestions] = useState<Question[]>([]);
  const [activeTab, setActiveTab] = useState<'manual' | 'import'>('manual');
  const [bulkText, setBulkText] = useState("");
  const [gridSize, setGridSize] = useState({ r: 2, c: 2 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setGridSize({ r: rows, c: cols });
      const sanitized = questions.map(q => ({
        ...q,
        options: [...(q.options || ["A", "B", "C", "D"])],
        correctAnswer: q.correctAnswer ?? 0
      }));
      setTempQuestions(sanitized);
      setBulkText("");
      setActiveTab('manual');
    }
  }, [isOpen, questions, rows, cols]);

  const handleGridResize = (newR: number, newC: number) => {
    const newTotal = newR * newC;
    setGridSize({ r: newR, c: newC });
    setTempQuestions(prev => {
      const current = [...prev];
      if (current.length >= newTotal) {
        return current.slice(0, newTotal);
      } else {
        const missing = newTotal - current.length;
        for (let i = 0; i < missing; i++) {
          current.push({
            id: current.length + 1,
            text: `Câu hỏi số ${current.length + 1}?`,
            options: ["", "", "", ""],
            correctAnswer: 0
          });
        }
        return current;
      }
    });
  };

  const handleQuestionChange = (index: number, text: string) => {
    setTempQuestions(prev => {
      const clone = [...prev];
      clone[index] = { ...clone[index], text };
      return clone;
    });
  };

  const handleOptionChange = (qIndex: number, optIndex: number, text: string) => {
    setTempQuestions(prev => {
      const clone = [...prev];
      const newOptions = [...clone[qIndex].options];
      newOptions[optIndex] = text;
      clone[qIndex] = { ...clone[qIndex], options: newOptions };
      return clone;
    });
  };

  const handleCorrectAnswerChange = (qIndex: number, optIndex: number) => {
    setTempQuestions(prev => {
      const clone = [...prev];
      clone[qIndex] = { ...clone[qIndex], correctAnswer: optIndex };
      return clone;
    });
  };

  const handleSave = () => {
    const finalQuestions = tempQuestions.map((q, idx) => ({ ...q, id: idx + 1 }));
    onSave(finalQuestions, gridSize.r, gridSize.c);
    onClose();
  };

  // --- Parsing Logic ---
  const parseTextContent = (text: string) => {
    // Normalize: Add newlines before options A. B. C. D. if they are inline
    // e.g. "Question? A. opt1 B. opt2" -> "Question?\nA. opt1\nB. opt2"
    let procText = text.replace(/([^\n])\s+([A-D][\.\)])/g, "$1\n$2");
    
    // Normalize: Remove excessive blank lines
    const lines = procText.split(/\r?\n/).map(l => l.trim()).filter(l => l);
    
    const newQuestions: Question[] = [];
    let currentQ: Partial<Question> = { options: [] };
    
    const finalizeQuestion = () => {
      if (currentQ.text) {
        // Ensure options array exists and has 4 slots
        const opts = currentQ.options || [];
        // Pad with empty if < 4
        while (opts.length < 4) opts.push("");
        // Slice if > 4
        const finalOpts = opts.slice(0, 4);
        
        newQuestions.push({
            id: 0, 
            text: currentQ.text,
            options: finalOpts,
            correctAnswer: currentQ.correctAnswer ?? 0
        } as Question);
      }
      currentQ = { options: [] };
    };

    for (const line of lines) {
       // Check for Answer/Key
       const ansMatch = line.match(/^(?:Đáp án|Answer|Kết quả|Key|ĐA)[:\s\.-]+([A-D]|[1-4])/i);
       if (ansMatch) {
          let val = ansMatch[1].toUpperCase();
          if (/[1-4]/.test(val)) currentQ.correctAnswer = parseInt(val) - 1;
          else currentQ.correctAnswer = val.charCodeAt(0) - 65;
          continue;
       }

       // Check for Option starting with A. B. C. D. or A) B)
       const optMatch = line.match(/^([A-D])[\.\)]\s*(.*)/i);
       if (optMatch) {
          // If we found an option but no text yet, weird case, but let's push it
          if (!currentQ.options) currentQ.options = [];
          currentQ.options.push(optMatch[2] || "");
          continue;
       }

       // Check for New Question Start (e.g., "1.", "Câu 1:", "Question 1")
       // OR if we already have options for current question, ANY text is likely next question
       if ((currentQ.options && currentQ.options.length > 0)) {
           finalizeQuestion();
       }

       // Is this a question?
       const qMatch = line.match(/^(?:Câu|Question|Bài)?\s*\d+[\.\:]\s*(.*)/i);
       if (qMatch) {
           if (currentQ.text) finalizeQuestion(); // Flush previous if exists
           currentQ.text = qMatch[1] || line;
       } else {
           // It's just text.
           if (!currentQ.text) {
               // New question text (un-numbered)
               currentQ.text = line;
           } else {
               // Append to existing question text (multiline question)
               // But only if we haven't started collecting options
               if (!currentQ.options || currentQ.options.length === 0) {
                   currentQ.text += " " + line;
               } else {
                   // We have text, we have options... and we found more text not matching option/answer?
                   // Probably new question without number
                   finalizeQuestion();
                   currentQ.text = line;
               }
           }
       }
    }
    // Flush last
    finalizeQuestion();

    if (newQuestions.length === 0) {
        alert("Không tìm thấy câu hỏi nào. Vui lòng kiểm tra định dạng (Câu hỏi ở 1 dòng, các đáp án A. B. C. D. ở các dòng tiếp theo).");
        return;
    }

    // Merge logic
    const limit = gridSize.r * gridSize.c;
    const merged = [...tempQuestions];
    
    // Fill new questions into current grid slots
    newQuestions.forEach((nq, idx) => {
        if (idx < limit) {
            merged[idx] = { ...nq, id: idx + 1 };
        }
    });

    setTempQuestions(merged);
    setActiveTab('manual');
    alert(`Đã tìm thấy ${newQuestions.length} câu hỏi. Đã nhập ${Math.min(newQuestions.length, limit)} câu vào lưới.`);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        const rows = await readXlsxFile(file);
        let dataRows = rows;
        // Skip header if likely
        if (rows.length > 0 && String(rows[0][0]).toLowerCase().includes("câu")) {
          dataRows = rows.slice(1);
        }

        const newQs: Question[] = [];
        dataRows.forEach((row: any) => {
           // Skip empty rows
           if (!row[0]) return;
           const text = String(row[0]);
           // Columns B, C, D, E for options
           const options = [
             String(row[1] || ""), 
             String(row[2] || ""), 
             String(row[3] || ""), 
             String(row[4] || "")
           ];
           
           let correctIndex = 0;
           // Column F for answer
           const ansRaw = String(row[5] || "").trim().toUpperCase();
           if (["A", "1"].includes(ansRaw)) correctIndex = 0;
           else if (["B", "2"].includes(ansRaw)) correctIndex = 1;
           else if (["C", "3"].includes(ansRaw)) correctIndex = 2;
           else if (["D", "4"].includes(ansRaw)) correctIndex = 3;
           else {
               // Try fuzzy match
               const idx = options.findIndex(o => o.toUpperCase() === ansRaw);
               if (idx >= 0) correctIndex = idx;
           }
           newQs.push({ id: 0, text, options, correctAnswer: correctIndex });
        });
        
        // Fill logic
        const limit = gridSize.r * gridSize.c;
        const merged = [...tempQuestions];
        newQs.forEach((nq, idx) => {
            if (idx < limit) merged[idx] = { ...nq, id: idx + 1 };
        });
        setTempQuestions(merged);
        setActiveTab('manual');
        alert(`Đã nhập từ Excel: ${Math.min(newQs.length, limit)} câu.`);

      } else if (file.name.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        // Check if mammoth is available properly
        const mammothLib = (mammoth as any).default || mammoth;
        if (!mammothLib || !mammothLib.extractRawText) {
             throw new Error("Thư viện đọc Word chưa tải xong hoặc lỗi. Vui lòng thử lại.");
        }
        
        const result = await mammothLib.extractRawText({ arrayBuffer });
        setBulkText(result.value); // Show text in textarea for user to verify
        parseTextContent(result.value);
        
      } else if (file.name.endsWith('.txt')) {
        const text = await file.text();
        setBulkText(text);
        parseTextContent(text);
      }
    } catch (error: any) {
      console.error(error);
      alert(`Lỗi khi đọc file: ${error.message || error}`);
    } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="bg-yellow-400 p-4 border-b-4 border-yellow-500 flex-shrink-0 flex justify-between items-center">
          <h2 className="text-2xl font-bold text-white uppercase tracking-wide drop-shadow-md">
            Cài Đặt Trò Chơi
          </h2>
          <div className="flex items-center space-x-2 bg-white/20 p-2 rounded-lg">
            <TableCellsIcon className="w-5 h-5 text-white" />
            <select 
              value={`${gridSize.r}x${gridSize.c}`}
              onChange={(e) => {
                const [r, c] = e.target.value.split('x').map(Number);
                handleGridResize(r, c);
              }}
              className="bg-transparent text-white font-bold outline-none cursor-pointer text-sm"
            >
              {GRID_PRESETS.map(p => (
                <option key={`${p.r}x${p.c}`} value={`${p.r}x${p.c}`} className="text-gray-800">
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex border-b border-gray-200 bg-gray-50 flex-shrink-0">
          <button
            className={`flex-1 py-3 font-bold text-sm transition-colors ${activeTab === 'manual' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-500 hover:bg-gray-100'}`}
            onClick={() => setActiveTab('manual')}
          >
            Danh Sách Câu Hỏi ({tempQuestions.length})
          </button>
          <button
            className={`flex-1 py-3 font-bold text-sm transition-colors ${activeTab === 'import' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-500 hover:bg-gray-100'}`}
            onClick={() => setActiveTab('import')}
          >
            Nhập Nhanh / Tải File
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar flex-grow bg-gray-50">
          {activeTab === 'manual' ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-6">
                {tempQuestions.map((q, qIndex) => (
                  <div key={qIndex} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold shadow text-sm">
                        {qIndex + 1}
                      </div>
                      <input
                        type="text"
                        value={q.text}
                        onChange={(e) => handleQuestionChange(qIndex, e.target.value)}
                        placeholder={`Câu hỏi số ${qIndex + 1}...`}
                        className="flex-1 p-2 border-b-2 border-gray-200 focus:border-blue-500 focus:outline-none bg-transparent font-bold text-gray-800"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 pl-11">
                      {q.options.map((opt, optIndex) => (
                        <div key={optIndex} className={`flex items-center space-x-2 p-1.5 rounded-lg border ${q.correctAnswer === optIndex ? 'border-green-400 bg-green-50' : 'border-gray-100 bg-white'}`}>
                          <input
                            type="radio"
                            name={`correct-answer-${qIndex}`}
                            checked={q.correctAnswer === optIndex}
                            onChange={() => handleCorrectAnswerChange(qIndex, optIndex)}
                            className="w-4 h-4 text-green-600 focus:ring-green-500 cursor-pointer flex-shrink-0"
                          />
                          <span className="text-gray-400 font-bold text-xs w-4">{String.fromCharCode(65 + optIndex)}.</span>
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => handleOptionChange(qIndex, optIndex, e.target.value)}
                            className="flex-1 bg-transparent border-none focus:ring-0 text-sm"
                            placeholder="Nhập đáp án..."
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 text-sm text-blue-800">
                <p className="font-bold mb-2">Định dạng hỗ trợ:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <p className="font-semibold underline">Excel (.xlsx)</p>
                        <p className="text-xs mt-1 text-gray-600">
                            A: Câu hỏi | B-E: 4 Đáp án | F: Đáp án đúng
                        </p>
                    </div>
                    <div>
                         <p className="font-semibold underline">Word (.docx) / Text</p>
                         <p className="text-xs mt-1 text-gray-600">
                             Câu 1: Nội dung...<br/>
                             A. Đáp án 1  B. Đáp án 2...<br/>
                             Đáp án: A
                         </p>
                    </div>
                </div>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".xlsx,.xls,.docx,.txt"
                onChange={handleFileUpload}
              />
              
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl flex items-center justify-center space-x-2 text-gray-600 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-all group"
              >
                <ArrowUpTrayIcon className="w-6 h-6 group-hover:animate-bounce" />
                <span className="font-semibold">Tải lên file (Excel / Word / TXT)</span>
              </button>

              <div className="relative">
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Hoặc dán nội dung câu hỏi vào đây..."
                  className="w-full h-48 p-3 border-2 border-gray-200 rounded-xl focus:border-blue-400 focus:ring-0 outline-none transition-colors resize-none text-sm font-mono"
                />
                <div className="absolute bottom-2 right-2">
                   <ClipboardDocumentListIcon className="w-5 h-5 text-gray-400" />
                </div>
              </div>

              <button 
                onClick={() => parseTextContent(bulkText)}
                disabled={!bulkText.trim()}
                className="w-full py-3 bg-blue-500 text-white rounded-xl font-bold shadow hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                Xử Lý Văn Bản
              </button>
            </div>
          )}
        </div>

        <div className="bg-gray-50 p-4 flex justify-end space-x-3 flex-shrink-0 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-gray-600 font-semibold hover:bg-gray-200 transition-colors"
          >
            Hủy Bỏ
          </button>
          <button
            onClick={handleSave}
            className="px-6 py-2 rounded-xl bg-green-500 text-white font-bold shadow-lg shadow-green-500/30 hover:bg-green-600 hover:shadow-green-500/50 transform active:scale-95 transition-all"
          >
            Lưu & Áp Dụng
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;