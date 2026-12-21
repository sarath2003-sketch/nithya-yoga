import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ChevronDown, Send, Layers } from 'lucide-react';
import { HiCursorArrowRipple } from 'react-icons/hi2';
import { IoIosTimer } from 'react-icons/io';
import { PiHandTap } from 'react-icons/pi';
import useMeasure from 'react-use-measure';

const springTransition = {
  type: 'spring',
  stiffness: 600,
  damping: 50,
  mass: 1,
};

export const YOGA_ACCORDION_ITEMS = [
  {
    id: 1,
    title: 'Surya Namaskar & Warmup Flow',
    titleTa: 'சூரிய நமஸ்காரம் & உடல் தளர்வுப் பயிற்சி',
    icon: <HiCursorArrowRipple className="size-4 -rotate-12" style={{ color: 'var(--primary)' }} />,
    content:
      '12 foundational postures synchronized with rhythmic pranayama to warm up joints, enhance spine flexibility, and boost circulation.',
    contentTa:
      'மூட்டுகளை தளர்த்தவும், முதுகெலும்பு நெகிழ்வுத்தன்மை மற்றும் இரத்த ஓட்டத்தை அதிகரிக்கவும் மூச்சுப் பயிற்சியுடன் கூடிய 12 அடிப்படை நிலைகள்.'
  },
  {
    id: 2,
    title: 'Asana Alignment & Posture Focus',
    titleTa: 'ஆசன நிலைகள் & உடல் சமநிலை',
    icon: <Layers size={20} style={{ color: 'var(--primary)' }} />,
    content:
      'Step-by-step guidance on Vrikshasana, Bhujangasana, and Virabhadrasana with precision micro-adjustments for balance and core stability.',
    contentTa:
      'விருக்ஷாசனம், புஜங்காசனம் மற்றும் வீரபத்ராசனம் ஆகியவற்றிற்கான படிப்படியான வழிகாட்டுதல் மற்றும் சமநிலை நுணுக்கங்கள்.'
  },
  {
    id: 3,
    title: 'Pranayama & Breath Synchronization',
    titleTa: 'பிராணாயாமம் & சுவாச ஒத்திசைவு',
    icon: <PiHandTap size={22} className="-rotate-12" style={{ color: 'var(--primary)' }} />,
    content:
      'Conscious breath control techniques including Nadi Shodhana and Kapalabhati to calm the nervous system and deepen inner presence.',
    contentTa:
      'நரம்பு மண்டலத்தை அமைதிப்படுத்தவும் மன ஒருமைப்பாட்டை ஆழப்படுத்தவும் நாடி சுத்தி மற்றும் கபாலபாதி சுவாசப் பயிற்சிகள்.'
  },
  {
    id: 4,
    title: 'Interactive Live Studio Guidance',
    titleTa: 'நேரலை வகுப்பு & வழிகாட்டுதல்',
    icon: <Send size={20} style={{ color: 'var(--primary)' }} />,
    content:
      'Real-time posture feedback from certified instructors, guided questions, and gentle beginner modifications for every body type.',
    contentTa:
      'தகுதிவாய்ந்த பயிற்றுநர்களிடமிருந்து நேரலை திருத்தங்கள், சந்தேக நிவர்த்தி மற்றும் தொடக்கநிலை மாற்றங்கள்.'
  },
  {
    id: 5,
    title: 'Shavasana & Sound Healing Relaxation',
    titleTa: 'சவாசனம் & இசை தியான ஓய்வு',
    icon: <IoIosTimer size={22} style={{ color: 'var(--primary)' }} />,
    content:
      'Deep restorative relaxation integrating 432Hz ambient sound waves and guided body-scan stillness to seal in practice benefits.',
    contentTa:
      '432Hz அமைதி அதிர்வுகள் மற்றும் வழிகாட்டப்பட்ட உடல்-மன ஓய்வு மூலம் பயிற்சியின் பலன்களை முழுமையாக்குதல்.'
  },
];

export const DEFAULT_ITEMS = [
  {
    id: 1,
    title: 'What is Interaction Design?',
    icon: <HiCursorArrowRipple className="size-3 -rotate-10 md:size-4" />,
    content:
      'Interaction design focuses on creating engaging interfaces with well-thought-out behaviors and actions.',
  },
  {
    id: 2,
    title: 'Principles & Patterns',
    icon: <Layers size={20} />,
    content:
      'Fundamental guidelines and repeated solutions that ensure consistency and usability in design.',
  },
  {
    id: 3,
    title: 'Usability & Accessibility',
    icon: <PiHandTap size={22} className="-rotate-20" />,
    content:
      'Designing experiences that are easy to use and accessible to people of all abilities.',
  },
  {
    id: 4,
    title: 'Prototyping & Testing',
    icon: <Send size={20} />,
    content:
      'Rapid experimentation and validation of ideas through prototypes and real user testing.',
  },
  {
    id: 5,
    title: 'UX Optimisation',
    icon: <IoIosTimer size={22} />,
    content:
      'Improving user experience by analyzing behavior and refining interactions over time.',
  },
];

const AccordionItem = ({
  item,
  setOpenId,
  index,
  total,
  openIndex,
  lang = 'en',
}) => {
  const [ref, bounds] = useMeasure();
  const isOpen = index === openIndex;

  const isFirst = index === 0;
  const isLast = index === total - 1;

  const isBeforeOpen = index === openIndex - 1;
  const isAfterOpen = index === openIndex + 1;

  const isAlone = (isAfterOpen && isLast) || (isBeforeOpen && isFirst);

  const BORDER_WIDTH = '1.5px';
  const BORDER_STYLE = 'solid';
  const borderTopWidth =
    isFirst || isAfterOpen || isOpen ? BORDER_WIDTH : '0px';
  const borderBottomWidth =
    isLast || isBeforeOpen || isOpen ? BORDER_WIDTH : '0px';
  const borderLeftWidth = BORDER_WIDTH;
  const borderRightWidth = BORDER_WIDTH;

  let borderTopLeftRadius = 0;
  let borderTopRightRadius = 0;
  let borderBottomLeftRadius = 0;
  let borderBottomRightRadius = 0;

  if (isOpen || isAlone) {
    borderTopLeftRadius = 18;
    borderTopRightRadius = 18;
    borderBottomLeftRadius = 18;
    borderBottomRightRadius = 18;
  } else if (isBeforeOpen) {
    borderBottomLeftRadius = 18;
    borderBottomRightRadius = 18;
  } else if (isAfterOpen) {
    borderTopLeftRadius = 18;
    borderTopRightRadius = 18;
  } else if (isFirst) {
    borderTopLeftRadius = 18;
    borderTopRightRadius = 18;
  } else if (isLast) {
    borderBottomLeftRadius = 18;
    borderBottomRightRadius = 18;
  }

  const borderColor = isOpen ? 'var(--primary)' : 'var(--border-color)';
  const backgroundColor = isOpen ? 'var(--bg-subtle)' : 'var(--bg-card)';
  const shadow = isOpen ? 'var(--shadow-card-hover)' : 'none';

  return (
    <MotionConfig transition={springTransition}>
      <motion.li layout style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        <motion.div
          animate={{
            borderTopLeftRadius,
            borderTopRightRadius,
            borderBottomLeftRadius,
            borderBottomRightRadius,
            boxShadow: shadow,
          }}
          style={{
            borderTopWidth,
            borderBottomWidth,
            borderLeftWidth,
            borderRightWidth,
            borderStyle: BORDER_STYLE,
            borderColor,
            background: backgroundColor,
            marginBlock: isOpen ? '12px' : '0px',
            overflow: 'hidden',
            transition: 'background-color 0.25s ease, border-color 0.25s ease',
          }}
        >
          <button
            type="button"
            onClick={() => setOpenId(isOpen ? null : item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              padding: '14px 16px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              textAlign: 'left',
              gap: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: 'var(--primary)' }}>
                {item.icon}
              </span>

              <span style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-heading)', lineHeight: 1.3 }}>
                {lang === 'ta' && item.titleTa ? item.titleTa : item.title}
              </span>
            </div>

            <motion.div 
              animate={{ rotate: isOpen ? 180 : 0 }} 
              transition={{ duration: 0.25 }}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginLeft: 'auto', color: isOpen ? 'var(--primary)' : 'var(--text-muted)' }}
            >
              <ChevronDown size={18} />
            </motion.div>
          </button>

          <motion.div
            initial={false}
            animate={{
              height: isOpen ? bounds.height : 0,
              opacity: isOpen ? 1 : 0,
            }}
            style={{ overflow: 'hidden' }}
          >
            <div ref={ref}>
              <div style={{ padding: '0 16px 16px 44px', fontSize: '12.5px', fontWeight: 500, lineHeight: 1.6, color: 'var(--text-sub)' }}>
                {lang === 'ta' && item.contentTa ? item.contentTa : item.content}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.li>
    </MotionConfig>
  );
};

export const CardSplitAccordion = ({ items, className = '', lang = 'en' }) => {
  const defaultItems = items ?? YOGA_ACCORDION_ITEMS;
  const [openId, setOpenId] = useState(null);

  const openIndex = defaultItems.findIndex((item) => item.id === openId);

  return (
    <div className={`flex w-full flex-col items-center justify-center transition-colors duration-500 ${className}`}>
      <ul className="w-full max-w-lg p-0 m-0">
        {defaultItems.map((item, index) => (
          <AccordionItem
            key={item.id}
            item={item}
            setOpenId={setOpenId}
            index={index}
            total={defaultItems.length}
            openIndex={openIndex}
            lang={lang}
          />
        ))}
      </ul>
    </div>
  );
};

export const AccordionApp = CardSplitAccordion;
export default CardSplitAccordion;
