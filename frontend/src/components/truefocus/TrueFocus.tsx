/**
 * TrueFocus 组件 - 实现文字聚焦动画效果
 * 
 * 该组件能够将一段文本拆分为单词，并通过模糊效果和边框高亮实现逐个聚焦的动画效果。
 * 支持自动轮播和手动交互两种模式，用户可以自定义动画速度、颜色和模糊程度等参数。
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import './TrueFocus.css';

/**
 * TrueFocus 组件属性接口
 */
interface TrueFocusProps {
    sentence?: string;        // 要显示的文本句子，默认为 'True Focus'
    separator?: string;       // 单词分隔符，默认为空格
    manualMode?: boolean;     // 是否启用手动模式（鼠标悬停控制），默认为 false
    blurAmount?: number;      // 非聚焦单词的模糊程度，默认为 5px
    borderColor?: string;     // 聚焦框的边框颜色，默认为 'green'
    glowColor?: string;       // 聚焦框的发光效果颜色，默认为 'rgba(0, 255, 0, 0.6)'
    animationDuration?: number; // 聚焦动画的持续时间（秒），默认为 0.5
    pauseBetweenAnimations?: number; // 自动模式下单词间的停顿时间（秒），默认为 1
}

/**
 * 聚焦框位置和尺寸接口
 */
interface FocusRect {
    x: number;     // 聚焦框的 X 坐标（相对于容器）
    y: number;     // 聚焦框的 Y 坐标（相对于容器）
    width: number; // 聚焦框的宽度
    height: number;// 聚焦框的高度
}

/**
 * TrueFocus 组件主函数
 * @param props 组件属性
 */
const TrueFocus: React.FC<TrueFocusProps> = ({
    sentence = 'True Focus',
    separator = ' ',
    manualMode = false,
    blurAmount = 5,
    borderColor = 'green',
    glowColor = 'rgba(0, 255, 0, 0.6)',
    animationDuration = 0.5,
    pauseBetweenAnimations = 1
}) => {
    // 将句子拆分为单词数组
    const words = sentence.split(separator);

    // 当前聚焦的单词索引
    const [currentIndex, setCurrentIndex] = useState<number>(0);

    // 手动模式下最后激活的单词索引
    const [lastActiveIndex, setLastActiveIndex] = useState<number | null>(null);

    // 容器元素引用
    const containerRef = useRef<HTMLDivElement>(null);

    // 存储所有单词元素引用的数组
    const wordRefs: React.MutableRefObject<(HTMLSpanElement | null)[]> = useRef([]);

    // 聚焦框的位置和尺寸状态
    const [focusRect, setFocusRect] = useState<FocusRect>({
        x: 0,
        y: 0,
        width: 0,
        height: 0
    });

    /**
     * 自动轮播效果 useEffect
     * 当 manualMode 为 false 时，自动切换聚焦的单词
     */
    useEffect(() => {
        if (!manualMode) {
            // 创建定时器，定时切换聚焦的单词
            const interval = setInterval(
                () => {
                    setCurrentIndex(prev => (prev + 1) % words.length);
                },
                // 计算总延迟：动画持续时间 + 停顿时间
                (animationDuration + pauseBetweenAnimations) * 1000
            );

            // 清理函数：组件卸载时清除定时器
            return () => clearInterval(interval);
        }
    }, [manualMode, animationDuration, pauseBetweenAnimations, words.length]);

    /**
     * 聚焦框位置更新 useEffect
     * 当 currentIndex 变化时，更新聚焦框的位置和尺寸
     */
    useEffect(() => {
        // 检查索引是否有效
        if (currentIndex === null || currentIndex === -1) return;

        // 获取当前激活单词的元素引用和容器元素引用
        const activeWordEl = wordRefs.current[currentIndex];
        const containerEl = containerRef.current;

        if (!activeWordEl || !containerEl) return;

        // 获取容器和激活单词的位置和尺寸信息
        const parentRect = containerEl.getBoundingClientRect();
        const activeRect = activeWordEl.getBoundingClientRect();

        // 计算聚焦框相对于容器的位置
        setFocusRect({
            x: activeRect.left - parentRect.left,
            y: activeRect.top - parentRect.top,
            width: activeRect.width,
            height: activeRect.height
        });
    }, [currentIndex, words.length]);

    /**
     * 鼠标进入单词事件处理函数
     * @param index 被鼠标悬停的单词索引
     */
    const handleMouseEnter = (index: number) => {
        if (manualMode) {
            setLastActiveIndex(index);  // 记录当前激活的索引
            setCurrentIndex(index);     // 设置当前聚焦的单词
        }
    };

    /**
     * 鼠标离开单词事件处理函数
     */
    const handleMouseLeave = () => {
        if (manualMode) {
            // 恢复到最后激活的单词或默认值
            setCurrentIndex(lastActiveIndex ?? 0);
        }
    };

    /**
     * 组件渲染函数
     */
    return (
        // 容器元素，用于定位聚焦框
        <div className="focus-container" ref={containerRef}>
            {/* 遍历单词数组，渲染每个单词 */}
            {words.map((word, index) => {
                // 判断当前单词是否为聚焦状态
                const isActive = index === currentIndex;
                return (
                    <span
                        key={index}
                        // 保存单词元素的引用
                        ref={el => {
                            if (el) {
                                wordRefs.current[index] = el;
                            }
                        }}
                        // 应用相应的 CSS 类
                        className={`focus-word ${manualMode ? 'manual' : ''} ${isActive && !manualMode ? 'active' : ''}`}
                        // 应用样式：根据是否激活状态设置模糊效果
                        style={
                            {
                                filter: manualMode
                                    ? isActive
                                        ? `blur(0px)`    // 手动模式下，当前悬停的单词不模糊
                                        : `blur(${blurAmount}px)` // 其他单词模糊
                                    : isActive
                                        ? `blur(0px)`    // 自动模式下，当前聚焦的单词不模糊
                                        : `blur(${blurAmount}px)`, // 其他单词模糊
                                transition: `filter ${animationDuration}s ease`, // 模糊效果过渡动画
                                '--border-color': borderColor, // CSS 变量：边框颜色
                                '--glow-color': glowColor     // CSS 变量：发光颜色
                            } as React.CSSProperties
                        }
                        // 鼠标事件处理（仅手动模式下生效）
                        onMouseEnter={() => handleMouseEnter(index)}
                        onMouseLeave={handleMouseLeave}
                    >
                        {word}
                    </span>
                );
            })}

            {/* 聚焦框动画元素 */}
            <motion.div
                className="focus-frame"
                // 动画属性：根据 focusRect 状态更新位置和尺寸
                animate={{
                    x: focusRect.x,
                    y: focusRect.y,
                    width: focusRect.width,
                    height: focusRect.height,
                    opacity: currentIndex >= 0 ? 1 : 0
                }}
                // 动画过渡效果配置
                transition={{
                    duration: animationDuration
                }}
                // 应用自定义颜色样式
                style={
                    {
                        '--border-color': borderColor,
                        '--glow-color': glowColor
                    } as React.CSSProperties
                }
            >
                {/* 聚焦框的四个角装饰元素 */}
                <span className="corner top-left"></span>
                <span className="corner top-right"></span>
                <span className="corner bottom-left"></span>
                <span className="corner bottom-right"></span>
            </motion.div>
        </div>
    );
};

export default TrueFocus;
