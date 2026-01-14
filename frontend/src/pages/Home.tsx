import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, useSpring, useMotionValue, AnimatePresence } from 'framer-motion';
import { Wrench, Target, ArrowUp, Image as ImageIcon, Loader2, Bot, MessageSquare, Download, Upload, Check, X, Plus, Sparkles, Pencil, Trash2 } from 'lucide-react';
import AnimatedList from '../components/animatedlist/AnimatedList';
import { ListDataItem } from '../components/animatedlist/AnimatedList';
import TextType from '../components/texttype/TextType';
// --- Components ---

interface ChatMessage {
    id: string;
    type: 'user' | 'assistant';
    text: string;
    image?: ListDataItem;
    timestamp: Date;
}




/**
 * Pixel Grid Overlay for high magnification levels
 */
const PixelGrid = ({ scale }: { scale: number }) => {
    if (scale < 4) return null;
    return (
        <div style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `
                linear-gradient(to right, rgba(255,255,255,0.1) 1px, transparent 1px),
                linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)
            `,
            backgroundSize: `${100 / scale}% ${100 / scale}%`,
            pointerEvents: 'none',
            zIndex: 5
        }} />
    );
};

/**
 * The main content being inspected
 */
const MainContentSource = ({ isPreview = false, selectedImage }: { isPreview?: boolean, selectedImage?: ListDataItem }) => {
    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
            color: 'white',
            userSelect: 'none',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Pattern background */}
            <div style={{
                position: 'absolute',
                inset: 0,
                opacity: 0.2,
                backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)',
                backgroundSize: '20px 20px'
            }} />

            <div style={{ zIndex: 1, textAlign: 'center', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {selectedImage ? (
                    <img
                        src={selectedImage.image}
                        alt={selectedImage.title}
                        style={{
                            maxWidth: '90%',
                            maxHeight: '90%',
                            objectFit: 'contain',
                            boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
                            borderRadius: '4px'
                        }}
                    />
                ) : (
                    <div style={{ opacity: 0.3, textAlign: 'center' }}>
                        <Target size={isPreview ? 80 : 48} style={{ color: '#6366f1', marginBottom: '1.5rem', display: 'block', margin: '0 auto 1.5rem' }} />
                    </div>
                )}
            </div>
        </div>
    );
};

// --- Main Page ---
function Home() {
    const [imageFileList, setImageFileList] = useState<ListDataItem[]>([]);
    const [selectedImageIdx, setSelectedImageIdx] = useState<number>(-1);
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
    const [selectedAgent, setSelectedAgent] = useState('chat');
    const [generatedImage, setGeneratedImage] = useState<ListDataItem | null>(null);
    const [viewMode, setViewMode] = useState<'original' | 'generated'>('original');
    const [isUploading, setIsUploading] = useState(false);
    const [inspectedMsgId, setInspectedMsgId] = useState<string | null>(null);
    const [isHintModalOpen, setIsHintModalOpen] = useState(false);
    const [selectedHintId, setSelectedHintId] = useState<string | null>(null);
    const [hints, setHints] = useState([
        { id: '1', title: '创意增强', desc: '提升画面色彩与构图张力', icon: <Sparkles size={16} /> },
        { id: '2', title: '细节修复', desc: '保持主人公形象不变，细节优化', icon: <ImageIcon size={16} /> },
        { id: '3', title: '智能补全', desc: '根据背景自动扩展画面内容', icon: <Bot size={16} /> },
    ]);

    const [hintDialog, setHintDialog] = useState<{
        type: 'add' | 'edit' | 'delete' | null;
        hintId?: string;
        title?: string;
        desc?: string;
    }>({ type: null });

    const handleAddHint = () => {
        setHintDialog({ type: 'add', title: '', desc: '' });
    };

    const handleEditHint = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        const hint = hints.find(h => h.id === id);
        if (!hint) return;
        setHintDialog({ type: 'edit', hintId: id, title: hint.title, desc: hint.desc });
    };

    const handleDeleteHint = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setHintDialog({ type: 'delete', hintId: id });
    };

    const confirmAddEdit = () => {
        if (!hintDialog.title || !hintDialog.desc) return;

        if (hintDialog.type === 'add') {
            const newHint = {
                id: Date.now().toString(),
                title: hintDialog.title,
                desc: hintDialog.desc,
                icon: <MessageSquare size={16} />
            };
            setHints(prev => [...prev, newHint]);
        } else if (hintDialog.type === 'edit' && hintDialog.hintId) {
            setHints(prev => prev.map(h => h.id === hintDialog.hintId ? {
                ...h,
                title: hintDialog.title!,
                desc: hintDialog.desc!
            } : h));
        }
        setHintDialog({ type: null });
    };

    const confirmDelete = () => {
        if (hintDialog.hintId) {
            setHints(prev => prev.filter(h => h.id !== hintDialog.hintId));
            if (selectedHintId === hintDialog.hintId) setSelectedHintId(null);
        }
        setHintDialog({ type: null });
    };

    const fileInputRef = useRef<HTMLInputElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    // 1. State for Magnification (Precision Photoshop style)
    const [magnification, setMagnification] = useState(1.0);
    const [isHovering, setIsHovering] = useState(false);
    const [ctrlPressed, setCtrlPressed] = useState(false);

    // Track Ctrl key globally
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.key === 'Meta') setCtrlPressed(true);
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.key === 'Meta') setCtrlPressed(false);
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        // Also capture ctrlKey from mouse for reliability
        const handleWindowMouseMove = (e: MouseEvent) => {
            if (e.ctrlKey !== ctrlPressed) setCtrlPressed(e.ctrlKey);
        };
        window.addEventListener('mousemove', handleWindowMouseMove);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('mousemove', handleWindowMouseMove);
        };
    }, [ctrlPressed]);

    const isMagnifying = isHovering && ctrlPressed;

    // 2. High-precision mouse values
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const containerRef = useRef<HTMLDivElement>(null);

    // 3. Smooth springs for the UI elements (lens movement)
    // We keep the lens movement smooth, but the *content* inside should be reactive
    const springX = useSpring(mouseX, { stiffness: 400, damping: 35 });
    const springY = useSpring(mouseY, { stiffness: 400, damping: 35 });

    // 4. Handle Mouse Interactions
    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        mouseX.set(e.clientX - rect.left);
        mouseY.set(e.clientY - rect.top);
    }, [mouseX, mouseY]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleNativeWheel = (e: WheelEvent) => {
            // macOS 触摸板两指缩放会触发 ctrlKey: true 的 wheel 事件
            if (e.ctrlKey) {
                e.preventDefault(); // 关键：阻止浏览器默认的整个网页缩放

                // 根据 deltaY 调整倍数。pinch-out (放大) 通常产生负的 deltaY
                const zoomSpeed = 0.01;
                const delta = -e.deltaY * zoomSpeed;

                setMagnification(prev => {
                    const next = prev + delta;
                    // 限制缩放范围在 1x 到 16x 之间
                    return Math.min(Math.max(next, 1), 16);
                });
            }
        };

        // 使用 native 监听并设置 passive: false，这样才能调用 preventDefault()
        container.addEventListener('wheel', handleNativeWheel, { passive: false });
        return () => container.removeEventListener('wheel', handleNativeWheel);
    }, []);

    // 5. Lens Styling
    const lensSize = 500; // Even larger lens for better inspection

    const fetchItems = useCallback(async () => {
        try {
            const response = await fetch('/api/user_templates/images');
            const apiResponse = await response.json();
            const data = apiResponse.data;
            const formattedItems: ListDataItem[] = data.images_list.map((item: any) => ({
                title: item.fileName,
                image: `/api/${item.filePath}`
            }));
            setImageFileList(formattedItems);
        } catch (error) {
            console.error('Error fetching items:', error);
        }
    }, []);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('/api/user_templates/template', {
                method: 'POST',
                body: formData,
            });

            if (response.ok) {
                await fetchItems(); // Refresh list
            } else {
                console.error('Upload failed');
            }
        } catch (error) {
            console.error('Error uploading file:', error);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const imageFileSelect = (_item: ListDataItem, index: number) => {
        setSelectedImageIdx(prevIdx => {
            const nextIdx = prevIdx === index ? -1 : index;
            if (nextIdx !== -1) {
                setViewMode('original');
                setInspectedMsgId(null);
            }
            return nextIdx;
        });
    }

    const effectiveImage = (() => {
        if (inspectedMsgId) {
            const msg = chatHistory.find(m => m.id === inspectedMsgId);
            if (msg?.image) return msg.image;
        }
        return viewMode === 'generated' ? (generatedImage || undefined) : imageFileList[selectedImageIdx];
    })();

    const handleSendLocal = () => {
        const inspectedMsg = inspectedMsgId ? chatHistory.find(m => m.id === inspectedMsgId) : null;
        const isUsingInspected = !!(inspectedMsg && inspectedMsg.image);
        const isUsingGenerated = !isUsingInspected && viewMode === 'generated' && !!generatedImage;

        if (isSending || (!message.trim() && selectedImageIdx === -1 && !isUsingGenerated && !isUsingInspected)) return;

        const userMessage = message;
        // 优先顺序：被点击的历史图 > 当前生成图 > 库里选中的图
        const selectedImageForChat = isUsingInspected
            ? inspectedMsg!.image!
            : (isUsingGenerated ? generatedImage! : (selectedImageIdx !== -1 ? imageFileList[selectedImageIdx] : undefined));

        // 对于已经生成的图（历史或新生成），其 image 字段是具体的网络地址，直接透传给 API
        const selectedImageForApi = (isUsingInspected || isUsingGenerated)
            ? (selectedImageForChat?.image as string)
            : selectedImageForChat;

        const userMsg: ChatMessage = {
            id: Date.now().toString(),
            type: 'user',
            text: userMessage,
            image: selectedImageForChat,
            timestamp: new Date()
        };
        setChatHistory(prev => [...prev, userMsg]);
        setMessage('');
        setIsSending(true);
        if (selectedAgent == 'chat') {
            handleSend(selectedImageForApi);
        } else {
            // 生成图片
            handleSendImage(selectedImageForApi);
        }
    }

    const handleSendImage = async (selectedImage: ListDataItem | string | undefined) => {
        const userMessage = message;
        try {
            const fileImage = typeof selectedImage === 'string' ? selectedImage : selectedImage?.title;
            const selectHint = selectedHintId ? hints.find(h => h.id === selectedHintId) : null;
            const response = await fetch('/api/ai/image', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    file: fileImage,
                    prompt: userMessage,
                    hint: selectedHintId ? selectHint?.desc : ""
                }),
            });
            const apiResponse = await response.json();
            const data = apiResponse.data;

            if (data) {
                const newImg: ListDataItem = {
                    title: `Generated_${Date.now()}`,
                    image: `${data}`
                };

                const assistantMsgId = (Date.now() + 1).toString();
                const assistantMsg: ChatMessage = {
                    id: assistantMsgId,
                    type: 'assistant',
                    text: '已生成',
                    image: newImg,
                    timestamp: new Date()
                };
                setChatHistory(prev => [...prev, assistantMsg]);

                setGeneratedImage(newImg);
                setInspectedMsgId(null); // Clear inspection when new image is generated
                setViewMode('generated');
            }
        } catch (error) {
            console.error('Error generating image:', error);
        } finally {
            setIsSending(false);
        }
    }

    const handleDownload = () => {
        const imageToDownload = effectiveImage;
        if (!imageToDownload || !imageToDownload.image) return;

        const link = document.createElement('a');
        link.href = imageToDownload.image;
        link.download = `${imageToDownload.title || 'image'}_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleSend = async (selectedImage: ListDataItem | string | undefined) => {
        const userMessage = message;
        const fileImage = typeof selectedImage === 'string' ? selectedImage : selectedImage?.title;
        const selectHint = selectedHintId ? hints.find(h => h.id === selectedHintId) : null;

        try {
            const assistantMsgId = (Date.now() + 1).toString();
            const assistantMsg: ChatMessage = {
                id: assistantMsgId,
                type: 'assistant',
                text: '',
                timestamp: new Date()
            };
            setChatHistory(prev => [...prev, assistantMsg]);

            const response = await fetch('/api/ai/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    file: fileImage,
                    prompt: userMessage,
                    hint: selectedHintId ? selectHint?.desc : ""
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("text/event-stream")) {
                console.warn("Expected SSE stream but got:", contentType);
            }

            const reader = response.body.getReader(); // 获取 ReadableStream 的 reader
            const decoder = new TextDecoder("utf-8"); // 解码器
            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();

                if (done) {
                    console.log("[fetch] SSE stream finished by client.");
                    break;
                }

                const chunk = decoder.decode(value, { stream: true });
                buffer += chunk;
                const lines = buffer.split(/\r?\n|\r/);
                buffer = lines.pop() || "";

                for (const line of lines) {
                    const trimmedLine = line.trim();
                    if (trimmedLine === "" || trimmedLine.startsWith(":")) {
                        continue;
                    }
                    if (trimmedLine.startsWith("event: ")) {
                        const eventName = trimmedLine.slice(7).trim();
                        if (eventName === 'end') {
                            return;
                        } else if (eventName === 'error') {
                            console.log("Received 'error' event from server.");

                        }
                    } else if (trimmedLine.startsWith("data: ")) {
                        const dataStr = trimmedLine.slice(6);
                        if (dataStr === "[DONE]") {
                            console.log("结束标记");
                            return;
                        }
                        setChatHistory(prev => prev.map(msg =>
                            msg.id === assistantMsgId ? { ...msg, text: msg.text + dataStr } : msg
                        ));
                    } else {
                        console.warn("Unexpected SSE line format:", trimmedLine);
                    }
                }
            }

            if (buffer.trim() !== "") {
                console.warn("Remaining buffer after stream end (should be empty):", buffer);
            }

        } catch (error) {
            console.error('SSE Error:', error);
        } finally {
            setIsSending(false);
        }
    }

    // Auto-scroll chat to bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendLocal();
        }
    };


    return (
        <div className="layout-container">
            {/* Sidebar Left: Tools */}
            <div className="side-panel">
                <div style={{ flex: 1, overflow: 'hidden' }}>
                    <AnimatedList
                        width="100%"
                        height="100%"
                        items={imageFileList}
                        selectedIndex={selectedImageIdx}
                        onItemSelect={imageFileSelect}
                        showGradients={true}
                        enableArrowNavigation={true}
                        displayScrollbar={false}
                    />
                </div>

                <div style={{ padding: '16px', flexShrink: 0 }}>
                    <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        accept="image/*"
                        onChange={handleFileUpload}
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                        style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            background: 'rgba(99, 102, 241, 0.1)',
                            color: '#6366f1',
                            border: '1px solid rgba(99, 102, 241, 0.2)',
                            borderRadius: '32px',
                            padding: '12px',
                            fontSize: '14px',
                            fontWeight: '600',
                            cursor: isUploading ? 'not-allowed' : 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseEnter={(e) => {
                            if (!isUploading) {
                                e.currentTarget.style.background = 'rgba(99, 102, 241, 0.15)';
                                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.3)';
                            }
                        }}
                        onMouseLeave={(e) => {
                            if (!isUploading) {
                                e.currentTarget.style.background = 'rgba(99, 102, 241, 0.1)';
                                e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.2)';
                            }
                        }}
                    >
                        {isUploading ? (
                            <Loader2 size={18} className="animate-spin" />
                        ) : (
                            <Upload size={18} />
                        )}
                        <span>{isUploading ? '正在上传...' : '上传新素材'}</span>
                    </button>
                </div>
            </div>

            {/* Middle Column: The Canvas */}
            <div
                className="main-content"
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
                ref={containerRef}
                style={{
                    cursor: 'crosshair',
                    background: '#000',
                    boxShadow: 'inset 0 0 100px rgba(0,0,0,0.5)',
                    position: 'relative'
                }}
            >
                {/* Ground Content with Dynamic Mask */}
                <div style={{
                    width: '100%',
                    height: '100%',
                    opacity: (isMagnifying || (isSending && selectedAgent === 'build')) ? 0.3 : 1,
                    filter: (isMagnifying || (isSending && selectedAgent === 'build')) ? 'blur(8px) grayscale(0.5)' : 'none',
                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)'
                }}>
                    <MainContentSource
                        selectedImage={effectiveImage}
                    />
                </div>

                {/* Loading Overlay for Image Generation */}
                <AnimatePresence>
                    {isSending && selectedAgent === 'build' && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                position: 'absolute',
                                inset: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'rgba(0,0,0,0.4)',
                                backdropFilter: 'blur(4px)',
                                zIndex: 150,
                                borderRadius: '32px'
                            }}
                        >
                            <div style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '16px',
                                padding: '32px',
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: '24px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                boxShadow: '0 20px 50px rgba(0,0,0,0.5)'
                            }}>
                                <Loader2 size={40} className="animate-spin" style={{ color: '#10b981' }} />
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{ fontSize: '16px', fontWeight: '600', color: 'white', marginBottom: '4px' }}>正在构建您的构思</div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Top Toggle Button (Floating) */}
                {generatedImage && (
                    <div style={{
                        position: 'absolute',
                        top: '20px',
                        left: '50%',
                        transform: 'translate(-50%, 0)',
                        zIndex: 100,
                        display: 'flex',
                        background: 'rgba(0,0,0,0.8)',
                        padding: '4px',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                    }}>
                        <button
                            onClick={() => {
                                setViewMode('original');
                                setInspectedMsgId(null);
                            }}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: 'none',
                                background: (viewMode === 'original' && !inspectedMsgId) ? '#6366f1' : 'transparent',
                                color: (viewMode === 'original' && !inspectedMsgId) ? 'white' : 'rgba(255,255,255,0.5)',
                                fontSize: '11px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            原图
                        </button>
                        <button
                            onClick={() => {
                                setViewMode('generated');
                                setInspectedMsgId(null);
                            }}
                            style={{
                                padding: '6px 12px',
                                borderRadius: '6px',
                                border: 'none',
                                background: viewMode === 'generated' ? '#10b981' : 'transparent',
                                color: viewMode === 'generated' ? 'white' : 'rgba(255,255,255,0.5)',
                                fontSize: '11px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s'
                            }}
                        >
                            新生成
                        </button>
                    </div>
                )}

                {/* Bottom Download Button (Floating) */}
                {((viewMode === 'generated' && generatedImage) || inspectedMsgId) && effectiveImage && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: 20, x: '-50%' }}
                        style={{
                            position: 'absolute',
                            bottom: '30px',
                            left: '50%',
                            zIndex: 100
                        }}
                    >
                        <button
                            onClick={handleDownload}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                background: 'rgba(16, 185, 129, 0.9)',
                                color: 'white',
                                border: 'none',
                                padding: '10px 20px',
                                borderRadius: '12px',
                                fontSize: '13px',
                                fontWeight: '600',
                                cursor: 'pointer',
                                boxShadow: '0 10px 30px rgba(16, 185, 129, 0.4)',
                                transition: 'all 0.3s ease',
                                backdropFilter: 'blur(10px)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = '#10b981';
                                e.currentTarget.style.transform = 'scale(1.05)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(16, 185, 129, 0.9)';
                                e.currentTarget.style.transform = 'scale(1)';
                            }}
                        >
                            <Download size={18} />
                            下载生成图
                        </button>
                    </motion.div>
                )}

                {/* COORDINATE READOUT (Photoshop Style) */}
                <AnimatePresence>
                    {isMagnifying && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{
                                position: 'absolute',
                                top: '20px',
                                left: '20px',
                                fontFamily: 'monospace',
                                fontSize: '11px',
                                color: '#6366f1',
                                background: 'rgba(0,0,0,0.8)',
                                padding: '4px 8px',
                                borderLeft: '2px solid #6366f1',
                                zIndex: 100
                            }}
                        >
                            X: {Math.round(mouseX.get())} Y: {Math.round(mouseY.get())} | ZOOM: {magnification.toFixed(1)}x
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* THE MAGNIFYING LENS */}
                <AnimatePresence>
                    {isMagnifying && (
                        <motion.div
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            style={{
                                position: 'absolute',
                                left: springX,
                                top: springY,
                                width: lensSize,
                                height: lensSize,
                                x: '-50%',
                                y: '-50%',
                                borderRadius: '12px', // Square-ish look like Photoshop panels
                                border: '1px solid rgba(255,255,255,0.2)',
                                background: '#111',
                                boxShadow: '0 50px 100px rgba(0,0,0,0.8), 0 0 0 1px rgba(255,255,255,0.05)',
                                overflow: 'hidden',
                                pointerEvents: 'none',
                                zIndex: 50
                            }}
                        >
                            {/* Lens Viewport */}
                            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                                <MagnifiedViewport
                                    mouseX={mouseX}
                                    mouseY={mouseY}
                                    mag={magnification}
                                    containerRef={containerRef}
                                    lensSize={lensSize}
                                    selectedImage={effectiveImage}
                                />

                                {/* Professional Crosshair Overlay */}
                                <div style={{
                                    position: 'absolute',
                                    inset: 0,
                                    border: '1px solid rgba(99, 102, 241, 0.3)',
                                    pointerEvents: 'none',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <div style={{ width: '10px', height: '1px', background: '#6366f1' }} />
                                    <div style={{ height: '10px', width: '1px', background: '#6366f1', position: 'absolute' }} />
                                </div>
                            </div>

                            {/* HUD bar inside lens */}
                            <div style={{
                                position: 'absolute',
                                bottom: 0,
                                width: '100%',
                                background: 'rgba(0,0,0,0.8)',
                                padding: '6px 10px',
                                fontSize: '10px',
                                color: 'rgba(255,255,255,0.5)',
                                borderTop: '1px solid rgba(255,255,255,0.05)',
                                display: 'flex',
                                justifyContent: 'space-between'
                            }}>
                                <span>{Math.round(magnification * 100)}%</span>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* Sidebar Right: Layers/Info */}
            <div className="side-panel" style={{ flexDirection: 'column', justifyContent: 'space-between', alignItems: 'stretch' }}>
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
                    <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
                        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.2)', fontWeight: '600' }}>会话</div>
                    </div>

                    <div
                        ref={chatContainerRef}
                        style={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '16px',
                            overflowY: 'auto',
                            paddingRight: '4px',
                            scrollbarWidth: 'none'
                        }}
                        className="no-scrollbar"
                    >
                        {chatHistory.length === 0 ? (
                            <div style={{ marginTop: '20px', opacity: 0.2, fontSize: '12px', textAlign: 'center' }}>
                                Start a conversation...
                            </div>
                        ) : (
                            chatHistory.map((msg) => (
                                <div
                                    key={msg.id}
                                    onClick={() => {
                                        if (msg.image) {
                                            setInspectedMsgId(prev => {
                                                const next = prev === msg.id ? null : msg.id;
                                                if (next) setViewMode('original');
                                                return next;
                                            });
                                        }
                                    }}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px',
                                        alignItems: msg.type === 'user' ? 'flex-end' : 'flex-start',
                                        width: '100%',
                                        cursor: msg.image ? 'pointer' : 'default',
                                        opacity: (inspectedMsgId && inspectedMsgId !== msg.id) ? 0.6 : 1,
                                        transform: inspectedMsgId === msg.id ? 'scale(1)' : 'scale(1)',
                                        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                                    }}>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        width: '100%',
                                        flexDirection: msg.type === 'user' ? 'row-reverse' : 'row'
                                    }}>
                                        <div style={{
                                            height: '2px',
                                            width: inspectedMsgId === msg.id ? '40px' : '20px',
                                            background: inspectedMsgId === msg.id ? '#6366f1' : (msg.type === 'user' ? '#10b981' : 'rgba(255, 255, 255, 0.4)'),
                                            transition: 'all 0.3s ease'
                                        }} />
                                        <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.2)' }}>
                                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div style={{
                                        background: inspectedMsgId === msg.id ? 'rgba(99, 102, 241, 0.2)' : (msg.type === 'user' ? 'rgba(99, 102, 241, 0.1)' : 'rgba(255,255,255,0.03)'),
                                        borderRadius: '8px',
                                        padding: '10px',
                                        border: inspectedMsgId === msg.id ? '1px solid #6366f1' : (msg.type === 'user' ? '1px solid rgba(99, 102, 241, 0.2)' : '1px solid rgba(255,255,255,0.05)'),
                                        maxWidth: '90%',
                                        boxShadow: inspectedMsgId === msg.id ? '0 10px 20px rgba(0,0,0,0.3)' : 'none',
                                        transition: 'all 0.3s ease'
                                    }}>
                                        {msg.image && (
                                            <div style={{
                                                marginBottom: '8px',
                                                borderRadius: '4px',
                                                overflow: 'hidden',
                                                border: '1px solid rgba(255,255,255,0.1)'
                                            }}>
                                                <img
                                                    src={msg.image.image}
                                                    alt={msg.image.title}
                                                    style={{ width: '100%', height: 'auto', display: 'block' }}
                                                />
                                                <div style={{ fontSize: '10px', padding: '4px', background: 'rgba(0,0,0,0.3)', color: 'rgba(255,255,255,0.5)' }}>
                                                    {msg.image.title}
                                                </div>
                                            </div>
                                        )}
                                        <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.8)', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                                            <TextType
                                                text={msg.text}
                                                loop={false}
                                            />
                                        </p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Bottom Input Area: Integrated Design */}
                <div style={{ padding: '20px' }}>
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        transition: 'all 0.3s ease',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                    }}
                        onFocusCapture={(e) => e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.5)'}
                        onBlurCapture={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                    >
                        {/* Agent Selector Header */}
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '10px 16px',
                            justifyContent: 'space-between',
                            background: 'rgba(255, 255, 255, 0.03)',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                        }}>
                            <div
                                style={{
                                    width: '100px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    cursor: 'pointer',
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    padding: '4px 10px',
                                    borderRadius: '8px',
                                    border: '1px solid rgba(255, 255, 255, 0.1)'
                                }}
                                onClick={() => setSelectedAgent(prev => prev === 'chat' ? 'build' : 'chat')}
                            >
                                <span style={{ fontSize: '12px', fontWeight: '600', color: 'rgba(255,255,255,0.9)' }}>
                                    @{selectedAgent === 'chat' ? 'Chat' : 'Builder'}
                                </span>
                                {selectedAgent === 'chat' ? <MessageSquare size={10} /> : <Bot size={10} />}
                            </div>

                            <div style={{
                                minWidth: '60px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                background: selectedHintId ? 'rgba(34, 197, 94, 0.1)' : 'rgba(255, 255, 255, 0.05)',
                                padding: '4px 10px',
                                borderRadius: '8px',
                                border: selectedHintId ? '1px solid #22c55e' : '1px solid rgba(255, 255, 255, 0.1)',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                boxShadow: selectedHintId ? '0 0 10px rgba(34, 197, 94, 0.2)' : 'none'
                            }}
                                onClick={() => setIsHintModalOpen(true)}
                            >
                                <span style={{ fontSize: '12px', fontWeight: '600', color: selectedHintId ? '#22c55e' : 'rgba(255,255,255,0.9)' }}>
                                    {selectedHintId ? hints.find(h => h.id === selectedHintId)?.title : 'hint'}
                                </span>
                                <Wrench size={10} style={{ color: selectedHintId ? '#22c55e' : 'inherit' }} />
                            </div>
                        </div>

                        <div style={{ padding: '16px' }}>
                            {/* Text Area / Input */}
                            <textarea
                                placeholder={selectedAgent === 'chat' ? "您正在与 Chat 聊天" : "您正在与 Builder 聊天"}
                                rows={3}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyDown={handleKeyDown}
                                style={{
                                    width: '100%',
                                    background: 'transparent',
                                    border: 'none',
                                    color: 'white',
                                    fontSize: '14px',
                                    outline: 'none',
                                    resize: 'none',
                                    fontFamily: 'inherit',
                                    lineHeight: '1.5'
                                }}
                            />

                            {/* Bottom Actions Row */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginTop: '12px'
                            }}>
                                <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                                    {(selectedImageIdx !== -1 || (viewMode === 'generated' && generatedImage) || inspectedMsgId) && (
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            background: inspectedMsgId ? 'rgba(99, 102, 241, 0.2)' : ((viewMode === 'generated' && generatedImage) ? 'rgba(16, 185, 129, 0.1)' : 'rgba(99, 102, 241, 0.1)'),
                                            padding: '4px 8px',
                                            borderRadius: '6px',
                                            border: inspectedMsgId ? '1px solid #6366f1' : ((viewMode === 'generated' && generatedImage) ? '1px solid rgba(16, 185, 129, 0.2)' : '1px solid rgba(99, 102, 241, 0.2)')
                                        }}>
                                            <ImageIcon size={12} style={{ color: inspectedMsgId ? '#6366f1' : ((viewMode === 'generated' && generatedImage) ? '#10b981' : '#6366f1') }} />
                                            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
                                                {inspectedMsgId ? '预览历史图片' : (viewMode === 'generated' && generatedImage ? '使用生成图' : imageFileList[selectedImageIdx]?.title)}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <motion.button
                                    whileHover={!isSending ? { scale: 1.05, backgroundColor: '#22c55e' } : {}}
                                    whileTap={!isSending ? { scale: 0.95 } : {}}
                                    disabled={isSending}
                                    style={{
                                        background: isSending ? 'rgba(16, 185, 129, 0.5)' : '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        width: '32px',
                                        height: '32px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: isSending ? 'not-allowed' : 'pointer',
                                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                                        opacity: isSending ? 0.7 : 1
                                    }}
                                    onClick={handleSendLocal}
                                >
                                    {isSending ? (
                                        <Loader2 size={18} strokeWidth={3} className="animate-spin" />
                                    ) : (
                                        <ArrowUp size={18} strokeWidth={3} />
                                    )}
                                </motion.button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal & Dialog Layer */}
            <AnimatePresence>
                {(isHintModalOpen || hintDialog.type) && (
                    <div style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        {/* Overlay with blur */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => {
                                setIsHintModalOpen(false);
                                setHintDialog({ type: null });
                            }}
                            style={{
                                position: 'absolute',
                                inset: 0,
                                background: 'rgba(0, 0, 0, 0.6)',
                                backdropFilter: 'blur(10px)',
                            }}
                        />

                        {/* main Hint List Modal */}
                        {isHintModalOpen && !hintDialog.type && (
                            <motion.div
                                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                                animate={{ scale: 1, opacity: 1, y: 0 }}
                                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                                style={{
                                    position: 'relative',
                                    width: '380px',
                                    background: '#1a1a1a',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    borderRadius: '24px',
                                    overflow: 'hidden',
                                    boxShadow: '0 30px 60px rgba(0,0,0,0.5)',
                                    zIndex: 1001
                                }}
                            >
                                {/* Header */}
                                <div style={{
                                    padding: '20px 24px',
                                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: 'white' }}>选择操作提示 (Hints)</h3>
                                    <button
                                        onClick={() => setIsHintModalOpen(false)}
                                        style={{
                                            background: 'rgba(255,255,255,0.05)',
                                            border: 'none',
                                            color: 'rgba(255,255,255,0.5)',
                                            padding: '5px',
                                            borderRadius: '8px',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <X size={18} />
                                    </button>
                                </div>

                                {/* List */}
                                <div style={{ padding: '12px', maxHeight: '400px', overflowY: 'auto' }}>
                                    {hints.map((hint) => (
                                        <div
                                            key={hint.id}
                                            onClick={() => {
                                                setSelectedHintId(prev => prev === hint.id ? null : hint.id);
                                                setIsHintModalOpen(false);
                                            }}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '16px',
                                                padding: '16px',
                                                borderRadius: '16px',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                                background: selectedHintId === hint.id ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
                                                border: selectedHintId === hint.id ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid transparent',
                                            }}
                                            onMouseEnter={(e) => {
                                                if (selectedHintId !== hint.id) {
                                                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                                                }
                                            }}
                                            onMouseLeave={(e) => {
                                                if (selectedHintId !== hint.id) {
                                                    e.currentTarget.style.background = 'transparent';
                                                }
                                            }}
                                        >
                                            <div style={{
                                                width: '40px',
                                                height: '40px',
                                                borderRadius: '12px',
                                                background: selectedHintId === hint.id ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: selectedHintId === hint.id ? '#22c55e' : 'rgba(255, 255, 255, 0.5)'
                                            }}>
                                                {hint.icon}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <div style={{ fontSize: '14px', fontWeight: '600', color: 'white', marginBottom: '2px' }}>{hint.title}</div>
                                                <div style={{ fontSize: '11px', color: 'rgba(255, 255, 255, 0.4)' }}>{hint.desc}</div>
                                            </div>
                                            <div style={{ display: 'flex', gap: '8px', opacity: 0.6 }}>
                                                <button
                                                    onClick={(e) => handleEditHint(hint.id, e)}
                                                    style={{
                                                        background: 'transparent',
                                                        border: 'none',
                                                        color: 'white',
                                                        padding: '4px',
                                                        cursor: 'pointer',
                                                        borderRadius: '4px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                                                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    onClick={(e) => handleDeleteHint(hint.id, e)}
                                                    style={{
                                                        background: 'transparent',
                                                        border: 'none',
                                                        color: '#ef4444',
                                                        padding: '4px',
                                                        cursor: 'pointer',
                                                        borderRadius: '4px',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}
                                                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'}
                                                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                            {selectedHintId === hint.id && (
                                                <Check size={18} style={{ color: '#22c55e' }} />
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Footer / Add button */}
                                <div style={{
                                    padding: '16px',
                                    borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                                    background: 'rgba(255, 255, 255, 0.02)'
                                }}>
                                    <button
                                        onClick={handleAddHint}
                                        style={{
                                            width: '100%',
                                            padding: '12px',
                                            borderRadius: '12px',
                                            border: '1px dashed rgba(255,255,255,0.2)',
                                            background: 'transparent',
                                            color: 'rgba(255,255,255,0.5)',
                                            fontSize: '13px',
                                            fontWeight: '500',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            cursor: 'pointer'
                                        }}>
                                        <Plus size={16} />
                                        <span>自定义智能体策略</span>
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* Secondary Dialog (Add/Edit/Delete) */}
                        {hintDialog.type && (
                            <motion.div
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                exit={{ scale: 0.8, opacity: 0 }}
                                style={{
                                    position: 'relative',
                                    width: '320px',
                                    background: '#222',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                    borderRadius: '20px',
                                    padding: '24px',
                                    boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
                                    zIndex: 1002
                                }}
                            >
                                {hintDialog.type === 'delete' ? (
                                    <>
                                        <h3 style={{ color: 'white', marginBottom: '12px', fontSize: '18px' }}>确定删除?</h3>
                                        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', marginBottom: '24px' }}>删除后将无法找回此 Hint 策略。</p>
                                        <div style={{ display: 'flex', gap: '12px' }}>
                                            <button
                                                onClick={() => setHintDialog({ type: null })}
                                                style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer' }}
                                            >取消</button>
                                            <button
                                                onClick={confirmDelete}
                                                style={{ flex: 1, padding: '10px', borderRadius: '10px', background: '#ef4444', border: 'none', color: 'white', fontWeight: '600', cursor: 'pointer' }}
                                            >立即删除</button>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <h3 style={{ color: 'white', marginBottom: '20px', fontSize: '18px' }}>{hintDialog.type === 'add' ? '新增策略' : '修改策略'}</h3>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                            <div>
                                                <label style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', display: 'block', marginBottom: '8px' }}>策略名称</label>
                                                <input
                                                    value={hintDialog.title}
                                                    onChange={(e) => setHintDialog(prev => ({ ...prev, title: e.target.value }))}
                                                    style={{ width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', color: 'white', outline: 'none' }}
                                                    placeholder="例如: 极致写实"
                                                />
                                            </div>
                                            <div>
                                                <label style={{ color: 'rgba(255,255,255,0.4)', fontSize: '12px', display: 'block', marginBottom: '8px' }}>描述说明</label>
                                                <textarea
                                                    value={hintDialog.desc}
                                                    onChange={(e) => setHintDialog(prev => ({ ...prev, desc: e.target.value }))}
                                                    style={{ width: '100%', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '10px', color: 'white', outline: 'none', height: '80px', resize: 'none' }}
                                                    placeholder="描述此策略的用途..."
                                                />
                                            </div>
                                            <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                                                <button
                                                    onClick={() => setHintDialog({ type: null })}
                                                    style={{ flex: 1, padding: '10px', borderRadius: '10px', background: 'rgba(255,255,255,0.05)', border: 'none', color: 'white', cursor: 'pointer' }}
                                                >取消</button>
                                                <button
                                                    onClick={confirmAddEdit}
                                                    style={{ flex: 1, padding: '10px', borderRadius: '10px', background: '#22c55e', border: 'none', color: 'white', fontWeight: '600', cursor: 'pointer' }}
                                                >保存</button>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </motion.div>
                        )}
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}

/**
 * MagnifiedViewport handles the actual transform logic for the lens content
 */
function MagnifiedViewport({ mouseX, mouseY, mag, containerRef, lensSize, selectedImage }: any) {
    const [style, setStyle] = useState({});

    useEffect(() => {
        const update = () => {
            if (!containerRef.current) return;
            const center = lensSize / 2;

            // Calculate the required translation so that the point under the mouse
            // in the original content (mouseX, mouseY) is at the center of the lens.
            // Formula: Center - (MousePos * Magnification)
            const tx = center - (mouseX.get() * mag);
            const ty = center - (mouseY.get() * mag);

            setStyle({
                transform: `translate(${tx}px, ${ty}px) scale(${mag})`,
                width: containerRef.current.clientWidth,
                height: containerRef.current.clientHeight,
                transformOrigin: '0 0',
                position: 'absolute'
            });
        };

        const unsubX = mouseX.on("change", update);
        const unsubY = mouseY.on("change", update);
        update(); // Initial sync

        return () => {
            unsubX();
            unsubY();
        };
    }, [mouseX, mouseY, mag, containerRef, lensSize]);

    return (
        <div style={{ width: '100%', height: '100%', position: 'relative' }}>
            <div style={style}>
                <MainContentSource isPreview selectedImage={selectedImage} />
                <PixelGrid scale={mag} />
            </div>
        </div>
    );
}

export default Home;