import { motion } from 'motion/react';
import { memo } from 'react';
import { BossId, BossMood } from '../types/game';

interface BossAvatarProps {
  bossId: BossId | 'mystery' | 'human_rival';
  mood?: BossMood;
  size?: 'sm' | 'md' | 'lg';
}

const BOSS_PALETTES: Record<
  BossId | 'mystery' | 'human_rival',
  { bgTop: string; accent: string; skin: string; hair: string; coat: string }
> = {
  ke_gac_cua: { bgTop: '#1E293B', accent: '#94A3B8', skin: '#C8A082', hair: '#27272A', coat: '#1E2430' },
  bong_dem: { bgTop: '#3B0D14', accent: '#EF4444', skin: '#1F2430', hair: '#0F1117', coat: '#181A22' },
  than_bai: { bgTop: '#3A260A', accent: '#F59E0B', skin: '#D6A987', hair: '#191B24', coat: '#261B12' },
  sat_thu_ben_cang: { bgTop: '#0B2F26', accent: '#10B981', skin: '#B5896B', hair: '#1C1917', coat: '#132420' },
  ba_chu_song_bac: { bgTop: '#3D0F2B', accent: '#EC4899', skin: '#E5BCA1', hair: '#1E1019', coat: '#331224' },
  ke_doc_vi: { bgTop: '#241442', accent: '#8B5CF6', skin: '#C9A892', hair: '#312E81', coat: '#1A162B' },
  vua_lat_keo: { bgTop: '#0C2B3E', accent: '#38BDF8', skin: '#C79F82', hair: '#CBD5E1', coat: '#1B2432' },
  dao_phu_ngam: { bgTop: '#3E1A08', accent: '#F97316', skin: '#A67C62', hair: '#18181B', coat: '#241610' },
  hoang_de_bong_toi: { bgTop: '#2B0D42', accent: '#A855F7', skin: '#B89B8C', hair: '#E2E8F0', coat: '#1C112B' },
  ac_ma_ban_cuoc: { bgTop: '#4A0808', accent: '#DC2626', skin: '#7F1D1D', hair: '#09090B', coat: '#1C0A0A' },
  tay_sung_mien_tay: { bgTop: '#3A2307', accent: '#D97706', skin: '#D4A17A', hair: '#451A03', coat: '#45230A' },
  nu_doc_duoc: { bgTop: '#062C1E', accent: '#10B981', skin: '#E6C2A8', hair: '#064E3B', coat: '#0E241C' },
  co_may_thep_den: { bgTop: '#1E293B', accent: '#94A3B8', skin: '#475569', hair: '#334155', coat: '#0F172A' },
  gia_kim_su: { bgTop: '#0B253A', accent: '#38BDF8', skin: '#D4AE92', hair: '#E2E8F0', coat: '#172554' },
  tuong_cuop_sa_mac: { bgTop: '#3B1F06', accent: '#F59E0B', skin: '#B5835A', hair: '#1C1917', coat: '#291709' },
  phu_thuy_xac_suat: { bgTop: '#2E1042', accent: '#A855F7', skin: '#C7A994', hair: '#1E1B4B', coat: '#1F0C33' },
  ky_si_bong_ma: { bgTop: '#191C42', accent: '#6366F1', skin: '#94A3B8', hair: '#312E81', coat: '#11142B' },
  tham_tu_tuyet_mat: { bgTop: '#0A2438', accent: '#0EA5E9', skin: '#D6AE90', hair: '#1E293B', coat: '#1E2430' },
  tong_tai_hac_am: { bgTop: '#3B091A', accent: '#E11D48', skin: '#DFB699', hair: '#09090B', coat: '#18181B' },
  chua_te_hoang_kim: { bgTop: '#4A3106', accent: '#FBBF24', skin: '#E5BE9E', hair: '#FEF08A', coat: '#451A03' },
  chien_binh_cyborg: { bgTop: '#062B36', accent: '#06B6D4', skin: '#64748B', hair: '#0F172A', coat: '#0B1A24' },
  nu_hoang_bang_gia: { bgTop: '#0C2D48', accent: '#7DD3FC', skin: '#E8EEF5', hair: '#BAE6FD', coat: '#163552' },
  phap_su_hoa_nguc: { bgTop: '#3E1306', accent: '#F97316', skin: '#B87654', hair: '#431407', coat: '#290C04' },
  ke_gac_thoi_gian: { bgTop: '#332806', accent: '#FACC15', skin: '#CDB199', hair: '#E2E8F0', coat: '#1E1B12' },
  long_vuong_dan_bac: { bgTop: '#062B26', accent: '#14B8A6', skin: '#99F6E4', hair: '#0F766E', coat: '#042F2E' },
  ao_thuat_gia_vo_cuc: { bgTop: '#3B0D2B', accent: '#EC4899', skin: '#DFBA9D', hair: '#18181B', coat: '#240920' },
  dai_tuong_ngan_ha: { bgTop: '#0D2147', accent: '#3B82F6', skin: '#C9A286', hair: '#CBD5E1', coat: '#0F1C3A' },
  ac_than_huyet_nguyet: { bgTop: '#420715', accent: '#E11D48', skin: '#A6545F', hair: '#09090B', coat: '#26040D' },
  ke_thong_tri_hu_vo: { bgTop: '#240B3D', accent: '#8B5CF6', skin: '#1E1B4B', hair: '#090717', coat: '#140826' },
  than_chet_dinh_menh: { bgTop: '#45050F', accent: '#F43F5E', skin: '#E2E8F0', hair: '#09090B', coat: '#120408' },
  mystery: { bgTop: '#161B26', accent: '#F59E0B', skin: '#0F131C', hair: '#090B10', coat: '#141822' },
  human_rival: { bgTop: '#0E293B', accent: '#38BDF8', skin: '#D4A98B', hair: '#1E293B', coat: '#162233' },
};

export const BossAvatar = memo(function BossAvatar({ bossId, mood = 'idle', size = 'md' }: BossAvatarProps) {
  const sizeClass =
    size === 'sm' ? 'w-12 h-12' : size === 'lg' ? 'w-24 h-24' : 'w-20 h-20';

  const isHurt = mood === 'hurt';
  const isThinking = mood === 'thinking';
  const isDefeated = mood === 'defeated';
  const isSmug = mood === 'smug';

  const p = BOSS_PALETTES[bossId];

  return (
    <motion.div
      animate={
        isHurt
          ? { x: [-6, 6, -4, 4, 0], scale: [1, 0.94, 1.02, 1] }
          : isThinking
          ? { y: [0, -2, 0] }
          : { y: 0, x: 0, scale: 1 }
      }
      transition={{ duration: isHurt ? 0.35 : 1.4, repeat: isThinking ? Infinity : 0 }}
      className={`relative ${sizeClass} rounded-xl overflow-hidden bg-[#101218] border ${
        isHurt
          ? 'border-red-500/80 shadow-[0_0_24px_rgba(239,68,68,0.45)]'
          : isSmug
          ? 'border-amber-500/60 shadow-[0_0_20px_rgba(245,158,11,0.28)]'
          : 'border-white/12 shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
      } shrink-0 select-none`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id={`bg-${bossId}`} cx="50%" cy="30%" r="72%">
            <stop offset="0%" stopColor={p.bgTop} />
            <stop offset="100%" stopColor="#090A0F" />
          </radialGradient>
        </defs>

        <rect width="120" height="120" fill={`url(#bg-${bossId})`} />
        <polygon points="30,0 90,0 112,120 8,120" fill="white" opacity="0.035" />

        {/* Coat / Shoulders */}
        <path
          d="M14 120 C18 90, 36 82, 60 82 C84 82, 102 90, 106 120 Z"
          fill={p.coat}
          stroke={p.accent}
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />

        <g opacity={isDefeated ? 0.5 : 1}>
          {/* Mystery Ranked Silhouette */}
          {bossId === 'mystery' && (
            <g>
              <path d="M26 94 C22 50, 34 20, 60 18 C86 20, 98 50, 94 94 Z" fill="#12151F" stroke={p.accent} strokeOpacity="0.4" strokeWidth="1.4" />
              <ellipse cx="60" cy="56" rx="20" ry="24" fill="#07080C" />
              <text x="60" y="65" textAnchor="middle" fontSize="28" fontWeight="bold" fill={p.accent} opacity="0.9">
                ?
              </text>
            </g>
          )}

          {/* Stage 1: Kẻ Gác Cửa - Cap & scar */}
          {bossId === 'ke_gac_cua' && (
            <g>
              <ellipse cx="60" cy="56" rx="20" ry="24" fill={p.skin} />
              <path d="M36 44 C36 28, 84 28, 84 44 Z" fill="#1E293B" stroke={p.accent} strokeWidth="1.2" />
              <path d="M32 44 L88 44 L84 49 L36 49 Z" fill="#0F172A" />
              <circle cx="51" cy="55" r="2.6" fill="#0F172A" />
              <circle cx="69" cy="55" r="2.6" fill="#0F172A" />
              <line x1="65" y1="48" x2="73" y2="64" stroke="#991B1B" strokeWidth="1.6" />
              <path d={isHurt ? 'M54 68 Q60 65 66 68' : 'M53 69 L67 68'} stroke="#3B2314" strokeWidth="2.2" fill="none" />
            </g>
          )}

          {/* Stage 2: Trùm Bóng Đêm - Hooded metallic half-mask */}
          {bossId === 'bong_dem' && (
            <g>
              <path d="M26 94 C22 52, 34 20, 60 18 C86 20, 98 52, 94 94 Z" fill="#151821" stroke="rgba(239,68,68,0.4)" strokeWidth="1.5" />
              <ellipse cx="60" cy="56" rx="21" ry="25" fill="#0B0C10" />
              <path d="M40 58 L60 66 L80 58 L77 77 L60 84 L43 77 Z" fill="#272C3A" stroke="#525B73" strokeWidth="1.5" />
              <path d="M43 49 L54 52 L44 53 Z" fill={isHurt ? '#FCA5A5' : '#EF4444'} />
              <path d="M77 49 L66 52 L76 53 Z" fill={isHurt ? '#FCA5A5' : '#EF4444'} />
            </g>
          )}

          {/* Stage 3: Thần Bài Bịp - Spectacles + playing card */}
          {bossId === 'than_bai' && (
            <g>
              <polygon points="45,84 60,115 75,84" fill="#1E1410" />
              <polygon points="57,86 63,86 65,114 55,114" fill="#D97706" />
              <ellipse cx="60" cy="54" rx="20" ry="24" fill={p.skin} />
              <path d="M39 48 C39 27, 55 22, 66 24 C78 26, 82 36, 80 48 C74 37, 50 35, 39 48 Z" fill={p.hair} />
              <circle cx="50" cy="52" r="7.5" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" strokeWidth="1.8" />
              <circle cx="70" cy="52" r="7.5" fill="rgba(245,158,11,0.28)" stroke="#F59E0B" strokeWidth="1.8" />
              <line x1="57.5" y1="52" x2="62.5" y2="52" stroke="#F59E0B" strokeWidth="1.8" />
              <path d={isHurt ? 'M54 69 Q60 64 66 69' : 'M52 67 Q61 72 69 64'} fill="none" stroke="#3B2314" strokeWidth="2.2" />
            </g>
          )}

          {/* Stage 4: Sát Thủ Bến Cảng - Bandana & Beard */}
          {bossId === 'sat_thu_ben_cang' && (
            <g>
              <ellipse cx="60" cy="55" rx="20" ry="24" fill={p.skin} />
              <path d="M38 42 C42 25, 78 25, 82 42 L78 48 L42 48 Z" fill="#064E3B" stroke={p.accent} strokeWidth="1.2" />
              <path d="M40 60 L60 76 L80 60 L77 78 L60 85 L43 78 Z" fill="#14532D" opacity="0.92" />
              <circle cx="50" cy="54" r="2.5" fill="#0F172A" />
              <circle cx="70" cy="54" r="2.5" fill="#0F172A" />
            </g>
          )}

          {/* Stage 5: Bà Chủ Sòng Bạc - Fur collar & Pearl earrings */}
          {bossId === 'ba_chu_song_bac' && (
            <g>
              <ellipse cx="60" cy="54" rx="19" ry="23" fill={p.skin} />
              <path d="M37 64 C34 32, 48 20, 60 22 C74 20, 86 32, 83 64 C78 44, 70 36, 60 36 C50 36, 42 44, 37 64 Z" fill={p.hair} />
              <path d="M45 50 L54 52 L46 53 Z" fill="#0F172A" />
              <path d="M75 50 L66 52 L74 53 Z" fill="#0F172A" />
              <path d="M54 67 Q60 70 66 67" stroke="#BE185D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <circle cx="39" cy="63" r="2.8" fill="#FBCFE8" />
              <circle cx="81" cy="63" r="2.8" fill="#FBCFE8" />
            </g>
          )}

          {/* Stage 6: Kẻ Đọc Vị - Twin neural goggles */}
          {bossId === 'ke_doc_vi' && (
            <g>
              <ellipse cx="60" cy="55" rx="20" ry="24" fill={p.skin} />
              <path d="M40 44 C40 24, 80 24, 80 44 Z" fill={p.hair} />
              <rect x="40" y="45" width="40" height="13" rx="6" fill="#0F172A" stroke="#8B5CF6" strokeWidth="1.6" />
              <circle cx="50" cy="51.5" r="4" fill="#A78BFA" />
              <circle cx="70" cy="51.5" r="4" fill="#A78BFA" />
              <line x1="53" y1="69" x2="67" y2="69" stroke="#3B2314" strokeWidth="2" />
            </g>
          )}

          {/* Stage 7: Vua Lật Kèo - Silver hair & cyber visor */}
          {bossId === 'vua_lat_keo' && (
            <g>
              <path d="M40 46 C40 28, 80 28, 80 46 L78 68 C75 76, 67 80, 60 80 C53 80, 45 76, 42 68 Z" fill={p.skin} />
              <path d="M38 46 C37 24, 58 19, 68 21 C79 23, 83 34, 81 46 C73 34, 48 33, 38 46 Z" fill={p.hair} />
              <rect x="43" y="45" width="34" height="10" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
              <rect x="47" y="48.5" width="11" height="3" rx="1" fill="#38BDF8" />
              <circle cx="69" cy="50" r="2.2" fill={isHurt ? '#EF4444' : '#F59E0B'} />
              <path d="M44 65 Q60 77 76 65 L73 75 Q60 82 47 75 Z" fill="#475569" opacity="0.85" />
            </g>
          )}

          {/* Stage 8: Đao Phủ Ngầm - Steel skull mask */}
          {bossId === 'dao_phu_ngam' && (
            <g>
              <ellipse cx="60" cy="54" rx="21" ry="25" fill={p.skin} />
              <path d="M39 54 L81 54 L76 79 L60 85 L44 79 Z" fill="#18181B" stroke="#F97316" strokeWidth="1.5" />
              <line x1="51" y1="62" x2="51" y2="76" stroke="#F97316" strokeWidth="1.8" />
              <line x1="60" y1="62" x2="60" y2="78" stroke="#F97316" strokeWidth="1.8" />
              <line x1="69" y1="62" x2="69" y2="76" stroke="#F97316" strokeWidth="1.8" />
              <path d="M44 46 L55 50 L45 51 Z" fill="#FB923C" />
              <path d="M76 46 L65 50 L75 51 Z" fill="#FB923C" />
            </g>
          )}

          {/* Stage 9: Hoàng Đế Bóng Tối - Crowned dark monarch */}
          {bossId === 'hoang_de_bong_toi' && (
            <g>
              <ellipse cx="60" cy="56" rx="20" ry="24" fill={p.skin} />
              <polygon points="39,38 45,20 54,32 60,16 66,32 75,20 81,38" fill="#1E1B4B" stroke="#A855F7" strokeWidth="1.6" />
              <circle cx="51" cy="54" r="3" fill="#C084FC" />
              <circle cx="69" cy="54" r="3" fill="#C084FC" />
              <path d="M52 70 L68 70" stroke="#312E81" strokeWidth="2.2" />
            </g>
          )}

          {/* Stage 10: Ác Ma Bàn Cược - Horned Demon Boss */}
          {bossId === 'ac_ma_ban_cuoc' && (
            <g>
              {/* Curved Horns */}
              <path d="M42 42 C28 32, 26 16, 36 10 C35 22, 42 30, 48 36 Z" fill="#18181B" stroke="#EF4444" strokeWidth="1.4" />
              <path d="M78 42 C92 32, 94 16, 84 10 C85 22, 78 30, 72 36 Z" fill="#18181B" stroke="#EF4444" strokeWidth="1.4" />
              <ellipse cx="60" cy="56" rx="21" ry="24" fill={p.skin} stroke="#DC2626" strokeWidth="1.4" />
              <path d="M44 48 L56 54 L45 54 Z" fill="#FEF08A" />
              <path d="M76 48 L64 54 L75 54 Z" fill="#FEF08A" />
              <path d="M49 68 Q60 76 71 68" stroke="#09090B" strokeWidth="2.8" fill="none" />
              <polygon points="52,69 55,74 57,69" fill="#F8FAFC" />
              <polygon points="63,69 65,74 68,69" fill="#F8FAFC" />
            </g>
          )}

          {/* Human Solo Rival */}
          {bossId === 'human_rival' && (
            <g>
              <ellipse cx="60" cy="55" rx="20" ry="24" fill={p.skin} />
              <path d="M39 48 C39 27, 55 22, 66 24 C78 26, 82 36, 80 48 C74 37, 50 35, 39 48 Z" fill={p.hair} />
              <circle cx="51" cy="53" r="2.6" fill="#0F172A" />
              <circle cx="69" cy="53" r="2.6" fill="#0F172A" />
              <path d={isHurt ? 'M54 68 Q60 65 66 68' : 'M53 67 Q60 71 67 67'} fill="none" stroke="#3B2314" strokeWidth="2.2" />
            </g>
          )}

          {/* Stage 20 Major Boss: Chúa Tể Hoàng Kim */}
          {bossId === 'chua_te_hoang_kim' && (
            <g>
              <circle cx="60" cy="54" r="32" fill="none" stroke="#FBBF24" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="5 3" />
              <ellipse cx="60" cy="57" rx="20" ry="23" fill={p.skin} stroke="#FBBF24" strokeWidth="1.5" />
              <polygon points="36,38 42,16 52,29 60,12 68,29 78,16 84,38" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.6" />
              <circle cx="60" cy="24" r="2.8" fill="#EF4444" />
              <path d="M44 51 L55 54 L45 55 Z" fill="#FDE047" />
              <path d="M76 51 L65 54 L75 55 Z" fill="#FDE047" />
              <path d="M48 68 Q60 74 72 68" stroke="#78350F" strokeWidth="2.4" fill="none" />
            </g>
          )}

          {/* Stage 30 Final Major Boss: Thần Chết Định Mệnh */}
          {bossId === 'than_chet_dinh_menh' && (
            <g>
              {/* Scythe blade behind hood */}
              <path d="M84 18 C108 16, 114 48, 92 68 L84 58 C98 44, 96 28, 76 26 Z" fill="#E2E8F0" stroke="#F43F5E" strokeWidth="1.5" />
              <line x1="86" y1="20" x2="72" y2="112" stroke="#94A3B8" strokeWidth="3" />
              {/* Reaper Hood */}
              <path d="M24 102 C20 48, 34 14, 60 12 C86 14, 100 48, 96 102 Z" fill="#090A0F" stroke="#F43F5E" strokeWidth="1.6" />
              {/* Skull Face */}
              <ellipse cx="60" cy="55" rx="18" ry="21" fill="#E2E8F0" />
              <circle cx="51" cy="52" r="5" fill="#090A0F" />
              <circle cx="69" cy="52" r="5" fill="#090A0F" />
              <circle cx="51" cy="52" r="2.2" fill="#F43F5E" />
              <circle cx="69" cy="52" r="2.2" fill="#F43F5E" />
              <polygon points="57,63 60,57 63,63" fill="#090A0F" />
              <path d="M51 69 L69 69" stroke="#090A0F" strokeWidth="2" />
              <line x1="54" y1="66" x2="54" y2="72" stroke="#090A0F" strokeWidth="1.4" />
              <line x1="60" y1="66" x2="60" y2="72" stroke="#090A0F" strokeWidth="1.4" />
              <line x1="66" y1="66" x2="66" y2="72" stroke="#090A0F" strokeWidth="1.4" />
            </g>
          )}

          {/* Stages 11-19 & 21-29: Distinct Stylized Silhouettes */}
          {(bossId === 'tay_sung_mien_tay' ||
            bossId === 'tuong_cuop_sa_mac' ||
            bossId === 'tham_tu_tuyet_mat') && (
            <g>
              <ellipse cx="60" cy="57" rx="19" ry="22" fill={p.skin} />
              {/* Wide-brim hat */}
              <path d="M24 44 Q60 36 96 44 Q60 49 24 44 Z" fill={p.hair} stroke={p.accent} strokeWidth="1.2" />
              <path d="M38 42 L43 22 Q60 18 77 22 L82 42 Z" fill={p.coat} stroke={p.accent} strokeWidth="1.2" />
              <circle cx="51" cy="55" r="2.5" fill="#0F172A" />
              <circle cx="69" cy="55" r="2.5" fill="#0F172A" />
              {bossId === 'tuong_cuop_sa_mac' ? (
                <path d="M41 61 L60 72 L79 61 L75 79 L60 84 L45 79 Z" fill={p.accent} fillOpacity="0.82" />
              ) : (
                <path d={isHurt ? 'M53 69 Q60 65 67 69' : 'M52 68 L68 67'} stroke="#3B2314" strokeWidth="2.2" fill="none" />
              )}
            </g>
          )}

          {(bossId === 'nu_doc_duoc' ||
            bossId === 'phu_thuy_xac_suat' ||
            bossId === 'nu_hoang_bang_gia') && (
            <g>
              <ellipse cx="60" cy="56" rx="18.5" ry="22" fill={p.skin} />
              <path
                d="M36 66 C33 32, 48 18, 60 20 C72 18, 87 32, 84 66 C78 44, 70 36, 60 36 C50 36, 42 44, 36 66 Z"
                fill={p.hair}
              />
              {bossId === 'nu_hoang_bang_gia' && (
                <polygon points="44,32 50,16 60,26 70,16 76,32" fill="#7DD3FC" stroke="#E0F2FE" strokeWidth="1.2" />
              )}
              {bossId === 'phu_thuy_xac_suat' && (
                <polygon points="34,36 60,10 86,36" fill="#2E1065" stroke={p.accent} strokeWidth="1.4" />
              )}
              <circle cx="51" cy="53" r="2.6" fill={p.accent} />
              <circle cx="69" cy="53" r="2.6" fill={p.accent} />
              <path d="M53 67 Q60 71 67 67" stroke={p.accent} strokeWidth="2.2" fill="none" />
            </g>
          )}

          {(bossId === 'co_may_thep_den' ||
            bossId === 'chien_binh_cyborg' ||
            bossId === 'dai_tuong_ngan_ha') && (
            <g>
              <rect x="39" y="31" width="42" height="48" rx="14" fill={p.skin} stroke={p.accent} strokeWidth="1.8" />
              <rect x="44" y="45" width="32" height="11" rx="4" fill="#090D16" stroke={p.accent} strokeWidth="1.5" />
              <rect x="48" y="48.5" width="10" height="4" rx="1.5" fill={p.accent} />
              <rect x="62" y="48.5" width="10" height="4" rx="1.5" fill={isHurt ? '#EF4444' : p.accent} />
              <line x1="49" y1="67" x2="71" y2="67" stroke={p.accent} strokeOpacity="0.65" strokeWidth="2.2" />
              <line x1="60" y1="20" x2="60" y2="31" stroke={p.accent} strokeWidth="2" />
              <circle cx="60" cy="18" r="2.6" fill={p.accent} />
            </g>
          )}

          {(bossId === 'gia_kim_su' ||
            bossId === 'ke_gac_thoi_gian' ||
            bossId === 'ao_thuat_gia_vo_cuc') && (
            <g>
              <ellipse cx="60" cy="56" rx="19.5" ry="23" fill={p.skin} />
              <path d="M38 46 C38 25, 82 25, 82 46 Z" fill={p.hair} />
              {/* Monocle / Mystic Eyepiece */}
              <circle cx="69" cy="53" r="7" fill="rgba(255,255,255,0.08)" stroke={p.accent} strokeWidth="1.8" />
              <circle cx="50" cy="53" r="2.6" fill="#0F172A" />
              <circle cx="69" cy="53" r="2.4" fill={p.accent} />
              <path d="M51 68 Q60 73 69 66" stroke="#3B2314" strokeWidth="2.2" fill="none" />
              {bossId === 'ao_thuat_gia_vo_cuc' && (
                <rect x="40" y="20" width="40" height="18" rx="2" fill="#18181B" stroke={p.accent} strokeWidth="1.2" />
              )}
            </g>
          )}

          {(bossId === 'ky_si_bong_ma' ||
            bossId === 'tong_tai_hac_am' ||
            bossId === 'phap_su_hoa_nguc' ||
            bossId === 'long_vuong_dan_bac' ||
            bossId === 'ac_than_huyet_nguyet' ||
            bossId === 'ke_thong_tri_hu_vo') && (
            <g>
              {/* Horned / Crowned Elite Silhouette */}
              {(bossId === 'long_vuong_dan_bac' ||
                bossId === 'ac_than_huyet_nguyet' ||
                bossId === 'ke_thong_tri_hu_vo') && (
                <>
                  <path d="M42 42 C30 30, 30 16, 40 12 C40 22, 44 30, 49 36 Z" fill={p.coat} stroke={p.accent} strokeWidth="1.3" />
                  <path d="M78 42 C90 30, 90 16, 80 12 C80 22, 76 30, 71 36 Z" fill={p.coat} stroke={p.accent} strokeWidth="1.3" />
                </>
              )}
              <ellipse cx="60" cy="56" rx="20" ry="23" fill={p.skin} stroke={p.accent} strokeOpacity="0.65" strokeWidth="1.3" />
              <path d="M39 45 C42 26, 78 26, 81 45 C73 36, 47 36, 39 45 Z" fill={p.hair} />
              <path d="M44 50 L55 53 L45 55 Z" fill={p.accent} />
              <path d="M76 50 L65 53 L75 55 Z" fill={p.accent} />
              <path d={isHurt ? 'M53 70 Q60 66 67 70' : 'M52 68 Q60 72 68 68'} stroke="#09090B" strokeWidth="2.3" fill="none" />
            </g>
          )}
        </g>

        {mood === 'cuffed' && (
          <g>
            <rect width="120" height="120" fill="rgba(124,58,237,0.16)" />
            <line x1="12" y1="98" x2="108" y2="98" stroke="#A78BFA" strokeWidth="3" strokeDasharray="6 4" />
          </g>
        )}

        {isHurt && <rect width="120" height="120" fill="rgba(239,68,68,0.28)" />}
      </svg>
    </motion.div>
  );
});
