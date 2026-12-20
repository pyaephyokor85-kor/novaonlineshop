import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AccessibilityInfo, Animated, Image, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import './global.css';
import AdminRoute from './AdminRoute';
import { StorefrontMediaProvider, useStorefrontMedia } from './StorefrontMedia';
import { novaCatalog } from './data/nova-catalog';
import shopPricing from './data/shop-pricing.json';
import ShopIcon from './ShopIcon';
import SampleCampaign, { SampleInvitation } from './SampleCampaign';
import { FavoritesProvider, useFavorites } from './Favorites';
import { storefrontCategory, filterStorefront } from './lib/storefront-discovery.mjs';
import { scentLinkState, scentPath } from './lib/scent-links.mjs';
type BottleSize = keyof typeof shopPricing.sizes;
const money = (amount: number) => `${amount.toLocaleString('en-US')} Ks`;

type Tab = 'home' | 'discover' | 'advisor' | 'profile' | 'board';
type Product = { id: string; name: string; family: string; notes: string; price: string; color: string; accent: string; tag?: string; bioMyanmar?: string; originalReference?: string; brand?: string; category?: string; scentType?: string; longevityHours: number; tiktokCaption?: string; facebookPost?: string };
type PurchaseHistory = { productId: string; purchasedAt: string; quantity?: number; price?: string };
type Recommendation = { id: string; name: string; family: string[]; notes: string[]; price: string; score: number; matchedFamilies: string[]; matchedNotes: string[]; seasonalMatches: string[]; purchaseMatches: number; blocked: boolean };
type Message = { id: string; from: 'nova' | 'user'; text: string; recommendations?: Recommendation[] };
type FragranceProfile = { favoriteFamilies: string[]; preferredNotes: string[]; moods: string[]; occasions: string[]; dislikes: string[]; lastRecommendation?: string; updatedAt?: string };
const emptyProfile: FragranceProfile = { favoriteFamilies: [], preferredNotes: [], moods: [], occasions: [], dislikes: [] };
const PROFILE_ID_KEY = '@nova/fragrance-profile-id';
const SUPABASE_URL = process.env.EXPO_PUBLIC_NOVA_PREVIEW_SUPABASE_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_NOVA_PREVIEW_SUPABASE_ANON_KEY || process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = SUPABASE_URL && SUPABASE_ANON_KEY ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }) : null;
const getProfileId = async () => {
  const user = supabase ? (await supabase.auth.getSession()).data.session?.user : null;
  if (user) return user.id;
  let id = await AsyncStorage.getItem(PROFILE_ID_KEY);
  if (!id) {
    const session = await AsyncStorage.getItem('@nova/local-session');
    id = session?.startsWith('guest_') ? session : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await AsyncStorage.setItem(PROFILE_ID_KEY, id);
  }
  return id;
};
const guestProfileKey = (id: string) => `@nova/profile/${id}`;
const loadGuestProfile = async (id: string): Promise<FragranceProfile> => {
  const stored = await AsyncStorage.getItem(guestProfileKey(id));
  try { return stored ? { ...emptyProfile, ...JSON.parse(stored) } : emptyProfile; }
  catch { return emptyProfile; }
};
const isCloudUser = (id: string) => Boolean(supabase && id && !id.startsWith('guest_'));
const fromCloudProfile = (row: any): FragranceProfile => ({ favoriteFamilies: row.favorite_families || [], preferredNotes: row.preferred_notes || [], moods: row.moods || [], occasions: row.occasions || [], dislikes: row.dislikes || [], lastRecommendation: row.last_recommendation, updatedAt: row.updated_at });
const loadCloudProfile = async (userId: string) => { if (!supabase) return null; const { data, error } = await supabase.from('fragrance_profiles').select('*').eq('user_id', userId).maybeSingle(); if (error) throw error; return data ? fromCloudProfile(data) : emptyProfile; };
const saveCloudProfile = async (userId: string, profile: FragranceProfile) => { if (!supabase) return; const { error } = await supabase.from('fragrance_profiles').upsert({ user_id: userId, favorite_families: profile.favoriteFamilies, preferred_notes: profile.preferredNotes, moods: profile.moods, occasions: profile.occasions, dislikes: profile.dislikes, last_recommendation: profile.lastRecommendation }, { onConflict: 'user_id' }); if (error) throw error; };
const loadCloudPurchases = async (): Promise<PurchaseHistory[]> => { if (!supabase) return []; const { data, error } = await supabase.from('fragrance_purchases').select('product_id,purchased_at,quantity,price').order('purchased_at', { ascending: false }); if (error) throw error; return (data || []).map(row => ({ productId: row.product_id, purchasedAt: row.purchased_at, quantity: row.quantity, price: row.price || undefined })); };

const products: Product[] = novaCatalog.map(p => ({ ...p, family: p.familyLabel, notes: p.family.join(' · '), price: shopPricing.priceLabel, tag: storefrontCategory(p.category) }));
const productImages: Record<string, any> = {
  'NV-001': require('./NV-001.jpg'),
  'NV-002': require('./NV-002.jpg'),
  'NV-003': require('./NV-003.jpg'),
  'NV-004': require('./NV-004.jpg'),
  'NV-005': require('./NV-005.jpg'),
  'NV-006': require('./NV-006.jpg'),
  'NV-007': require('./NV-007.jpg'),
  'NV-008': require('./NV-008.jpg'),
  'NV-009': require('./NV-009.jpg'),
  'NV-010': require('./NV-010.jpg'),
  'NV-011': require('./NV-011.jpg'),
  'NV-012': require('./NV-012.jpg'),
  'NV-013': require('./NV-013.jpg'),
  'NV-014': require('./NV-014.jpg'),
  'NV-015': require('./NV-015.jpg'),
  'NV-016': require('./NV-016.jpg'),
  'NV-017': require('./NV-017.jpg'),
  'NV-018': require('./NV-018.jpg'),
  'NV-019': require('./NV-019.jpg'),
  'NV-020': require('./NV-020.jpg'),
  'NV-021': require('./NV-021.jpg'),
  'NV-022': require('./NV-022.jpg'),
  'NV-023': require('./NV-023.jpg'),
  'NV-024': require('./NV-024.jpg'),
  'NV-025': require('./NV-025.jpg'),
  'NV-026': require('./NV-026.jpg'),
  'NV-027': require('./NV-027.jpg'),
  'NV-028': require('./NV-028.jpg'),
  'NV-029': require('./NV-029.jpg'),
  'NV-030': require('./NV-030.jpg'),
  'NV-031': require('./NV-031.jpg'),
  'NV-032': require('./NV-032.jpg'),
};

function Bottle({ p, small = false }: { p: Product; small?: boolean }) {
  const rows = useStorefrontMedia();
  const override = rows?.find(row => row.id === p.id && row.kind === 'product');
  const source = override?.deleted || override?.enabled === false ? null : override?.image_url ? { uri: override.image_url } : productImages[p.id];
  if (source) return <View style={[s.bottleWrap, small && s.bottleWrapSmall]}><Image source={source} style={[s.productPhoto, small && s.productPhotoSmall]} resizeMode="contain" /></View>;
  return <View style={[s.bottleWrap, small && s.bottleWrapSmall]}><View style={[s.cap, { backgroundColor: p.accent }, small && s.capSmall]} /><View style={[s.bottle, { backgroundColor: p.color }, small && s.bottleSmall]}><View style={s.shine} /><Text style={[s.bottleMark, small && s.bottleMarkSmall]}>N</Text>{!small && <Text style={s.bottleWord}>NOVA</Text>}</View></View>;
}
const wearLabel = (p: Product) => `အနံ့ခံချိန် ${p.longevityHours.toLocaleString('my-MM-u-nu-mymr')} နာရီခန့်`;
function Card({ p, onPress }: { p: Product; onPress: () => void }) {
  const { width, fontScale } = useWindowDimensions();
  const favorites = useFavorites();
  const saved = favorites.ids.includes(p.id);
  const narrow = width < 360 || fontScale > 1.2;
  const cardWidth = narrow ? '100%' : (Math.min(width, 760) - 44) / 2;
  return <View style={[s.card, { width: cardWidth }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`View ${p.id} ${p.name} and order`} onPress={onPress} style={({ pressed }) => [s.cardLink, pressed && s.pressed]}>
      <View style={s.productImage}><Bottle p={p} small /></View>
      <View style={s.cardBody}>
        <View style={[s.productBadge, p.tag === 'Women' ? s.badgeWomen : p.tag === 'Unisex' ? s.badgeUnisex : null]}><Text style={s.cardTag}>{p.tag}</Text></View>
        <Text style={s.productCode}>{p.id}</Text>
        <Text style={s.productName}>{p.name}</Text>
        <Text style={s.family}>{p.family}</Text>
        <Text style={s.family}>{wearLabel(p)}</Text>
        <View style={s.priceLine}><Text style={s.price}>{money(shopPricing.sizes['10ml'])}</Text><Text style={s.cardSize}>10ml</Text></View>
        <Text style={s.alternatePrice}>30ml · {money(shopPricing.sizes['30ml'])}</Text>
      </View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${saved ? 'Remove' : 'Save'} ${p.id} ${p.name}${saved ? ' from' : ' to'} saved scents`} accessibilityState={{ selected: saved, disabled: !favorites.ready }} disabled={!favorites.ready} onPress={() => favorites.toggle(p.id)} style={s.favoriteButton}><ShopIcon name="heart" size={21} color={saved ? '#A97A23' : '#596170'} filled={saved} /></Pressable>
  </View>;
}
// The managed Live Board is the only home announcement source.
function BoardImage({ uri, label }: { uri: string; label: string }) {
  const [ratio, setRatio] = useState(16 / 9);
  useEffect(() => {
    let active = true;
    Image.getSize(uri, (width, height) => { if (active && width > 0 && height > 0) setRatio(width / height); }, () => {});
    return () => { active = false; };
  }, [uri]);
  return <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', aspectRatio: ratio }} accessibilityLabel={label} />;
}
function LiveShowcase({ go, heading }: { go: (t: Tab) => void; heading?: boolean }) {
  const media = useStorefrontMedia();
  const [activeSlide, setActiveSlide] = useState(0);
  const slides = (media || []).filter(row => row.kind === 'slide' && row.enabled && !row.deleted && (row.image_url || row.title || row.description));
  if (!slides.length) return heading ? <Text style={s.detailDescription}>{media === null ? 'ကြေညာချက်ကို လောလောဆယ် မဖတ်နိုင်သေးပါ။' : 'လက်ရှိ ကြေညာချက်အသစ် မရှိသေးပါ။'}</Text> : null;
  const index = activeSlide % slides.length;
  const slide = slides[index];
  return <View style={s.showcaseCard}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${slide.title}${slide.description ? '. ' + slide.description : ''}. ${slide.cta === 'advisor' ? 'Ask NOVA AI Agent' : 'Explore NOVA collection'}`} onPress={() => go(slide.cta)}>
      <>{slide.image_url ? <BoardImage key={slide.image_url} uri={slide.image_url} label={slide.title} /> : null}
      {heading && <View style={{ padding: 14 }}><Text style={s.liveBoardTitle}>{slide.title}</Text><Text style={s.showcaseControlText}>{slide.description}</Text></View>}</>
    </Pressable>
    {slides.length > 1 ? <View style={s.showcaseControls}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous announcement" onPress={() => setActiveSlide((index + slides.length - 1) % slides.length)} style={s.showcaseControl}><Text style={s.showcaseControlText}>ယခင်ပုံ</Text></Pressable>
      <Text style={s.showcaseControlText}>{index + 1} / {slides.length}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next announcement" onPress={() => setActiveSlide((index + 1) % slides.length)} style={s.showcaseControl}><Text style={s.showcaseControlText}>နောက်ပုံ</Text></Pressable>
    </View> : null}
  </View>;
}
// Living NOVA mascot: animate the authentic robot image without changing the AI backend.
function LivingNovaAgent({ size = 92, thinking = false, compact = false }: { size?: number; thinking?: boolean; compact?: boolean }) {
  const blink = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.25)).current;
  const [reduceMotion, setReduceMotion] = useState(false);
  const height = size * 765 / 800;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => { if (mounted) setReduceMotion(enabled); })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      blink.stopAnimation(); float.stopAnimation(); glow.stopAnimation();
      blink.setValue(0); float.setValue(0); glow.setValue(0.25);
      return;
    }
    // Two natural blinks, followed by a longer pause. The image stays recognizable.
    const blinkLoop = Animated.loop(Animated.sequence([
      Animated.delay(2600),
      Animated.timing(blink, { toValue: 1, duration: 95, useNativeDriver: true }),
      Animated.delay(110),
      Animated.timing(blink, { toValue: 0, duration: 125, useNativeDriver: true }),
      Animated.delay(170),
      Animated.timing(blink, { toValue: 1, duration: 80, useNativeDriver: true }),
      Animated.delay(85),
      Animated.timing(blink, { toValue: 0, duration: 110, useNativeDriver: true }),
      Animated.delay(3400),
    ]));
    blinkLoop.start();
    const floatLoop = compact ? null : Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: -2, duration: 1800, useNativeDriver: true }),
      Animated.timing(float, { toValue: 1, duration: 1800, useNativeDriver: true }),
    ]));
    floatLoop?.start();
    return () => { blinkLoop.stop(); floatLoop?.stop(); };
  }, [blink, float, glow, compact, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !thinking) {
      glow.stopAnimation();
      glow.setValue(0.25);
      return;
    }
    const thinkingLoop = Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 0.95, duration: 520, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0.25, duration: 520, useNativeDriver: true }),
    ]));
    thinkingLoop.start();
    return () => thinkingLoop.stop();
  }, [glow, thinking, reduceMotion]);

  return <View accessible accessibilityRole="image" accessibilityLabel={thinking ? 'NOVA AI Agent is thinking' : 'NOVA AI Agent, animated robot mascot'} style={{ width: size, height, overflow: 'visible' }}>
    <Animated.View style={{ width: size, height, transform: [{ translateY: float }] }}>
      <Image source={require('./assets/nova-ai-robot.jpg')} resizeMode="stretch" style={{ width: size, height }} accessible={false} />
      {/* The two eyelids briefly cover the glowing eyes in the original artwork. */}
      <Animated.View pointerEvents="none" style={[s.agentEyelid, { left: '36.2%', top: '29.9%', width: '10%', height: '10.5%', opacity: blink }]}>
        <View style={s.agentClosedEye} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[s.agentEyelid, { left: '57.4%', top: '32.3%', width: '10%', height: '10.5%', opacity: blink }]}>
        <View style={s.agentClosedEye} />
      </Animated.View>
      {thinking ? <Animated.View pointerEvents="none" style={[s.agentThinkingGlow, { opacity: glow }]} /> : null}
    </Animated.View>
  </View>;
}

const categories = ['All', 'Men', 'Women', 'Unisex'];
const categoryLabel: Record<string, string> = { All: 'အားလုံး', Men: 'အမျိုးသား', Women: 'အမျိုးသမီး', Unisex: 'ကျားမမရွေး' };
function CategoryTabs({ value, onChange }: { value: string; onChange: (category: string) => void }) {
  return <View accessibilityRole="tablist" accessibilityLabel="Scent categories" style={s.categoryTabs}>{categories.map(category => <Pressable key={category} accessibilityRole="tab" accessibilityState={{ selected: value === category }} onPress={() => onChange(category)} style={[s.categoryTab, value === category && s.categoryTabActive]}><Text style={[s.categoryLabel, value === category && s.categoryLabelActive]}>{categoryLabel[category]}</Text></Pressable>)}</View>;
}
function ScentSearch({ value, onChange, onSubmit, dark = false }: { value: string; onChange: (text: string) => void; onSubmit?: () => void; dark?: boolean }) {
  return <View style={[s.scentSearch, dark && s.scentSearchDark]}><ShopIcon name="search" size={21} color="#657083" /><TextInput accessibilityLabel="Search scents by NV code, name or family" placeholder="ရနံ့အမည်၊ NV Code နဲ့ ရှာပါ" placeholderTextColor="#727A86" value={value} onChangeText={onChange} onSubmitEditing={onSubmit} returnKeyType="search" autoCorrect={false} autoCapitalize="none" maxLength={100} style={s.scentSearchInput} />{value ? <Pressable accessibilityRole="button" accessibilityLabel="Clear scent search" onPress={() => onChange('')} style={s.clearSearch}><ShopIcon name="close" size={18} /></Pressable> : null}</View>;
}
function EmptyScents({ reset }: { reset: () => void }) {
  return <View style={s.emptyScents}><Text style={s.emptyTitle}>ရနံ့ မတွေ့သေးပါ</Text><Text style={s.emptyCopy}>Search နဲ့ Category ကို ပြောင်းရွေးပါ။ Saved စာရင်းအတွက် ရနံ့ပေါ်က Heart ကို နှိပ်ထားနိုင်ပါတယ်။</Text><Pressable accessibilityRole="button" onPress={reset} style={s.emptyReset}><Text style={s.emptyResetText}>ရနံ့အားလုံး ပြန်ကြည့်မယ်</Text></Pressable></View>;
}
type CollectionState = { query: string; category: string; savedOnly: boolean };
const promotionPath = '/promo/new-year';
function PromotionBanner({ open }: { open: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="နှစ်ကူးလက်ဆောင် အော်ဒါမှာယူမယ်" onPress={open} style={s.showcaseCard}>
    <Image source={require('./assets/new-year-gift.jpg')} resizeMode="contain" style={{ width: '100%', aspectRatio: 16 / 9 }} />
    <View style={{ position: 'absolute', bottom: 6, left: 12, backgroundColor: '#F4CE73', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 }}>
      <Text style={{ color: '#102B62', fontWeight: 'bold' }}>လက်ဆောင်နဲ့ မှာယူမယ် →</Text>
    </View>
  </Pressable>;
}

function PromotionOrder({ close }: { close: () => void }) {
  const [choice, setChoice] = useState<Product | null>(null);
  const [query, setQuery] = useState('');
  if (choice) return <Detail p={choice} promotion close={() => setChoice(null)} />;
  const options = products.filter(p => (p.id + ' ' + p.name).toLowerCase().includes(query.trim().toLowerCase()));
  return <SafeAreaView style={s.detail}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 32 }}>
    <Pressable accessibilityRole="button" onPress={close}><Text style={s.back}>‹ ဆိုင်သို့ ပြန်သွားရန်</Text></Pressable>
    <Text style={s.detailTitle}>နှစ်ကူးလက်ဆောင် မှာယူရန်</Text>
    <Text style={s.detailDescription}>10ml တစ်ပုလင်းဝယ်ရင် 2ml နှစ်ပုလင်း လက်ဆောင်။ မှာယူမယ့် 10ml ရနံ့ကို ရွေးပါ။</Text>
    <ScentSearch value={query} onChange={setQuery} />
    {options.map(p => <Pressable key={p.id} accessibilityRole="button" onPress={() => setChoice(p)} style={{ padding: 14, marginTop: 6, borderRadius: 12, backgroundColor: '#FFFDF9' }}>
      <Text style={{ fontWeight: 'bold', color: '#102B62' }}>{p.id} · {p.name} →</Text><Text>{p.family}</Text>
    </Pressable>)}
    {!options.length && <Text style={s.detailDescription}>ရနံ့အမည် သို့မဟုတ် NV code ဖြင့် ပြန်ရှာပါ။</Text>}
  </ScrollView></SafeAreaView>;
}

function Home({ go, pick, collection, setCollection, ask, onApply, openPromotion, samplesAvailable }: { openPromotion: () => void; go: (t: Tab) => void; pick: (p: Product) => void; collection: CollectionState; setCollection: (state: CollectionState) => void; ask: (prompt: string) => void; onApply: () => void; samplesAvailable: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 360 || fontScale > 1.2;
  const favorites = useFavorites();
  const matches: Product[] = filterStorefront(products, { ...collection, favoriteIds: favorites.ids });
  const visible = collection.query || collection.savedOnly ? matches : matches.slice(0, 4);
  const reset = () => setCollection({ query: '', category: 'All', savedOnly: false });
  const prompts = [
    ['Fresh', 'လတ်ဆတ်ပြီး ပေါ့ပါးတဲ့ ရနံ့တစ်မျိုး ရွေးပေးပါ။'],
    ['For Work', 'ရုံးတက်ဖို့ သင့်တော်တဲ့ ရနံ့တစ်မျိုး ရွေးပေးပါ။'],
    ['By Mood', 'ကျွန်တော့် စိတ်ခံစားချက်နဲ့ လိုက်မယ့် ရနံ့ကို အတူရွေးချယ်ချင်ပါတယ်။'],
  ];
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.homePage} showsVerticalScrollIndicator={false}>
    <View style={s.homeHeader}>
      <View style={s.brandRow}><View style={{ width: 44 }} /><Image source={require('./assets/nova-logo-authentic.png')} style={s.brandLogo} resizeMode="contain" accessibilityLabel="NOVA Inspired Perfume" /><Pressable accessibilityRole="button" accessibilityLabel="Open your NOVA account" onPress={() => go('profile')} style={s.brandAccount}><ShopIcon name="profile" size={23} color="#E8C977" /></Pressable></View>
      <ScentSearch dark value={collection.query} onChange={query => setCollection({ ...collection, query, category: query ? 'All' : collection.category })} onSubmit={() => go('discover')} />
    </View>
    <PromotionBanner open={openPromotion} />
    <Pressable accessibilityRole="button" onPress={() => go('board')} style={s.boardButton}><Text style={s.boardButtonText}>Live Board · ဆိုင်ကြေညာချက်များ →</Text></Pressable>
    <LiveShowcase go={go} />
    <View style={s.homeContent}>
      <View style={[s.adviserCard, stack && s.adviserCardStack]}>
        <View style={[s.adviserTop, stack && s.adviserTopStack]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Chat with NOVA AI Agent" onPress={() => ask('')} style={s.robotFrame}><LivingNovaAgent size={stack ? 98 : 82} /></Pressable>
          <View style={s.adviserWords}><Text style={s.adviserTitle}>Meet NOVA AI Agent</Text><Text style={s.adviserCopy}>Let’s find your scent.</Text><View style={s.adviserChips}>{prompts.map(([label, prompt]) => <Pressable key={label} accessibilityRole="button" accessibilityLabel={`Ask NOVA: ${label}`} onPress={() => ask(prompt)} style={s.adviserChip}><Text style={s.adviserChipText}>{label}</Text></Pressable>)}</View></View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Ask NOVA AI Agent" onPress={() => ask('')} style={s.adviserCta}><Text style={s.adviserCtaText}>Ask NOVA</Text></Pressable>
      </View>
      {samplesAvailable && <SampleInvitation onPress={onApply} />}
      <View style={s.sectionHead}><Text style={s.sectionTitle}>ရနံ့များ ရှာဖွေမယ်</Text><Pressable accessibilityRole="button" accessibilityLabel="Show saved scents" accessibilityState={{ selected: collection.savedOnly }} onPress={() => setCollection({ ...collection, savedOnly: !collection.savedOnly })} style={[s.savedFilter, collection.savedOnly && s.savedFilterActive]}><ShopIcon name="heart" size={16} color="#A97A23" filled={collection.savedOnly} /><Text style={s.savedFilterText}>{favorites.ids.length}</Text></Pressable></View>
      <CategoryTabs value={collection.category} onChange={category => setCollection({ ...collection, category })} />
      {favorites.error ? <Text accessibilityRole="alert" style={s.storeNotice}>{favorites.error}</Text> : null}
      {collection.query || collection.savedOnly ? <Text accessibilityLiveRegion="polite" style={s.resultCount}>{collection.savedOnly ? 'Saved on this device · ' : ''}{matches.length} မျိုး</Text> : null}
      <View style={s.grid}>{visible.map(p => <Card key={p.id} p={p} onPress={() => pick(p)} />)}</View>
      {!matches.length ? <EmptyScents reset={reset} /> : visible.length < matches.length ? <Pressable accessibilityRole="button" accessibilityLabel={`View all ${matches.length} ${collection.category} scents`} onPress={() => go('discover')} style={s.viewCollection}><Text style={s.viewCollectionText}>View all {matches.length} မျိုး</Text></Pressable> : null}
      <Text style={s.collectionFootnote}>NOVA Inspired Perfume · EDP</Text>
    </View>
  </ScrollView>;
}
function Discover({ pick, collection, setCollection }: { pick: (p: Product) => void; collection: CollectionState; setCollection: (state: CollectionState) => void }) {
  const favorites = useFavorites();
  const [family, setFamily] = useState('All');
  const families = ['All', 'Woody', 'Floral', 'Fresh', 'Oud'];
  const list: Product[] = filterStorefront(products, { ...collection, family, favoriteIds: favorites.ids });
  const reset = () => { setFamily('All'); setCollection({ query: '', category: 'All', savedOnly: false }); };
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.discoverPage} showsVerticalScrollIndicator={false}>
    <Text style={s.collectionEyebrow}>NOVA ရနံ့များ</Text><View style={s.sectionHead}><Text style={s.discoverTitle}>ရနံ့များ ရှာဖွေမယ်</Text><Pressable accessibilityRole="button" accessibilityLabel="Show saved scents" accessibilityState={{ selected: collection.savedOnly }} onPress={() => setCollection({ ...collection, savedOnly: !collection.savedOnly })} style={[s.savedFilter, collection.savedOnly && s.savedFilterActive]}><ShopIcon name="heart" size={16} color="#A97A23" filled={collection.savedOnly} /><Text style={s.savedFilterText}>{favorites.ids.length}</Text></Pressable></View>
    <ScentSearch value={collection.query} onChange={query => setCollection({ ...collection, query })} />
    <CategoryTabs value={collection.category} onChange={category => setCollection({ ...collection, category })} />
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={s.filters}>{families.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`Filter ${value} scent families`} accessibilityState={{ selected: value === family }} onPress={() => setFamily(value)} style={[s.filter, value === family && s.filterOn]}><Text style={[s.filterText, value === family && s.filterTextOn]}>{value === 'All' ? 'All families' : value}</Text></Pressable>)}</ScrollView>
    <Text accessibilityLiveRegion="polite" style={s.resultCount}>{collection.savedOnly ? 'Saved on this device · ' : ''}{list.length} မျိုး</Text>
    {favorites.error ? <Text accessibilityRole="alert" style={s.storeNotice}>{favorites.error}</Text> : null}
    <View style={s.grid}>{list.map(p => <Card key={p.id} p={p} onPress={() => pick(p)} />)}</View>{!list.length ? <EmptyScents reset={reset} /> : null}
  </ScrollView>;
}
const API_URL = (process.env.EXPO_PUBLIC_API_URL || '').replace(/\/$/, '');
const apiEndpoint = (route: string) => {
  if (Platform.OS !== 'web' && !API_URL) throw new Error('Set EXPO_PUBLIC_API_URL to your API server address for the mobile app.');
  return `${API_URL}${route}`;
};
const advisorTagLabels: Record<string, string> = { fresh: 'လတ်ဆတ်', woody: 'သစ်သားနံ့', floral: 'ပန်းနံ့', sweet: 'ချိုနံ့', aquatic: 'ရေသင်းသင်းနံ့', citrus: 'သံပရာမျိုးရနံ့', spicy: 'နွေးစပ်', warm: 'နွေးနွေး', clean: 'သန့်သန့်', fruity: 'အသီးနံ့', gourmand: 'အချိုပွဲဆန်', aromatic: 'အပင်ရနံ့သင်းသင်း', amber: 'အမ်ဘာ', musk: 'မတ်စ်', vanilla: 'ဗနီလာ', office: 'ရုံးသုံး', daily: 'နေ့စဉ်သုံး', evening: 'ညနေခင်း', date: 'ချိန်းတွေ့', light: 'သင်းသင်းလေး', soft: 'နူးညံ့' };
const advisorTag = (value: string) => advisorTagLabels[value.trim().normalize('NFKC').toLowerCase()] || value.trim();
const advisorTags = (values: string[]) => [...new Set(values.map(advisorTag).filter(Boolean))];

function ProfileMemory({ profile }: { profile: FragranceProfile }) {
  const items = advisorTags([...profile.favoriteFamilies, ...profile.preferredNotes]).slice(0, 4);
  return <View style={s.memoryCard}><View style={s.memoryTitleRow}><Text style={s.memoryTitle}>သင်နှစ်သက်တဲ့ ရနံ့</Text><Text style={s.memorySpark}>✦</Text></View><Text style={s.memoryCopy}>{items.length ? 'သင်ပြောထားတဲ့ ရနံ့အကြိုက်တွေပါ။' : 'နှစ်သက်တဲ့ ရနံ့လေးကို NOVA ကို ပြောပြလို့ရပါတယ်။'}</Text><View style={s.chipRow}>{items.map(item => <View style={s.chip} key={item}><Text style={s.chipText}>{item}</Text></View>)}</View>{profile.moods.length > 0 && <Text style={s.memoryMeta}>ခံစားချက်: {advisorTags(profile.moods).slice(0, 2).join(' · ')}</Text>}</View>;
}
function RecommendationStrip({ items, pick }: { items: Recommendation[]; pick: (p: Product) => void }) {
  return <View className="mt-1"><Text className="mb-2 text-[12px] font-bold tracking-[1.5px] text-nova-clay">သင့်အတွက် ရွေးပေးထားတဲ့ ရနံ့</Text><View style={{ gap: 8 }}>{items.filter(item => !item.blocked && products.some(p => p.id === item.id)).slice(0, 1).map(item => <View key={item.id} className="w-full rounded-2xl border border-[#E8DED1] bg-[#FFFDF9] p-3"><Text className="text-[12px] font-bold text-nova-ink">{item.id} · {products.find(p => p.id === item.id)?.name || item.name}</Text><Text className="mt-1 text-[12px] text-nova-clay">{products.find(p => p.id === item.id)?.family}</Text><Text className="mt-1 text-[12px] text-nova-muted">အနံ့ခံချိန် ၆ နာရီခန့်</Text><Text className="mt-2 text-[12px] leading-4 text-nova-muted">{item.matchedNotes.length ? `အကြိုက်နဲ့ ကိုက်တာ: ${advisorTags(item.matchedNotes).join('၊ ')}` : 'NOVA ရနံ့'}</Text>{item.seasonalMatches.length ? <Text className="mt-1 text-[12px] leading-4 text-[#A8754B]">ရာသီနဲ့လိုက်ဖက်မှု: {advisorTags(item.seasonalMatches).slice(0, 2).join('၊ ')}</Text> : null}{item.purchaseMatches > 0 ? <Text className="mt-1 text-[12px] leading-4 text-[#6D8B6F]">အရင်ဝယ်ခဲ့တဲ့ ရနံ့တွေကို အခြေခံထားပါတယ်</Text> : null}<Text className="mt-2 text-[13px] font-bold text-nova-ink">{shopPricing.priceLabel}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${item.id} အော်ဒါဖောင် ဖွင့်ရန်`} onPress={() => { const product = products.find(p => p.id === item.id); if (product) pick(product); }} style={{ minHeight: 44, justifyContent: 'center', marginTop: 8 }}><Text className="text-[13px] font-bold text-nova-ink">အော်ဒါဖောင်ဖွင့်မယ် →</Text></Pressable></View>)}</View></View>;
}
// Validate only the response fields used by the client; never display raw error bodies.
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const isStringArray = (value: unknown): value is string[] => Array.isArray(value) && value.every(item => typeof item === 'string');
const isAdvisorProfile = (value: unknown): value is FragranceProfile => isRecord(value)
  && ['favoriteFamilies', 'preferredNotes', 'moods', 'occasions', 'dislikes'].every(key => isStringArray(value[key]))
  && ['lastRecommendation', 'updatedAt'].every(key => value[key] === undefined || typeof value[key] === 'string');
const isAdvisorRecommendation = (value: unknown): value is Recommendation => isRecord(value)
  && ['id', 'name', 'price'].every(key => typeof value[key] === 'string')
  && ['family', 'notes', 'matchedFamilies', 'matchedNotes', 'seasonalMatches'].every(key => isStringArray(value[key]))
  && typeof value.score === 'number' && typeof value.purchaseMatches === 'number' && typeof value.blocked === 'boolean';
const isAdvisorResponse = (value: unknown): value is { reply: string; profile?: FragranceProfile | null; recommendations?: Recommendation[] | null } => isRecord(value)
  && typeof value.reply === 'string' && Boolean(value.reply.trim())
  && (value.profile == null || isAdvisorProfile(value.profile))
  && (value.recommendations == null || (Array.isArray(value.recommendations) && value.recommendations.every(isAdvisorRecommendation)));

const ADVISOR_HISTORY_LIMIT = 50;
const advisorHistoryKey = (id: string) => `@nova/advisor-history/${id}`;
const advisorGreeting: Message = { id: '1', from: 'nova', text: 'မင်္ဂလာပါ 😊 NOVA ပါ။ ဘယ်လိုရနံ့မျိုး ရှာနေလဲ၊ ကူညီပေးရမလား။' };
let advisorHistoryWrites: Promise<void> = Promise.resolve();
const rememberAdvisorHistory = (id: string, messages: Message[]) => {
  const value = JSON.stringify(messages.slice(-ADVISOR_HISTORY_LIMIT));
  advisorHistoryWrites = advisorHistoryWrites.then(() => AsyncStorage.setItem(advisorHistoryKey(id), value)).catch(() => {});
};
const isStoredAdvisorMessage = (value: unknown): value is Message => isRecord(value)
  && typeof value.id === 'string' && typeof value.text === 'string' && (value.from === 'nova' || value.from === 'user')
  && (value.recommendations === undefined || (Array.isArray(value.recommendations) && value.recommendations.every(isAdvisorRecommendation)));

function Advisor({ pick, openBoard, initialPrompt = '' }: { pick: (p: Product) => void; openBoard: () => void; initialPrompt?: string }) {
  const [input, setInput] = useState(initialPrompt); const [loading, setLoading] = useState(false); const [profile, setProfile] = useState<FragranceProfile>(emptyProfile); const [profileId, setProfileId] = useState(''); const [purchaseHistory, setPurchaseHistory] = useState<PurchaseHistory[]>([]);
  const [messages, setMessages] = useState<Message[]>([advisorGreeting]);
  const sending = useRef(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const id = await getProfileId();
        await advisorHistoryWrites;
        try {
          const raw = await AsyncStorage.getItem(advisorHistoryKey(id));
          const history: unknown = raw ? JSON.parse(raw) : null;
          if (active && Array.isArray(history)) {
            const restored = history.filter(isStoredAdvisorMessage).slice(-ADVISOR_HISTORY_LIMIT).map(message => message.id === advisorGreeting.id ? advisorGreeting : message);
            if (restored.length) setMessages(restored);
          }
        } catch { /* Chat remains usable if local history is unavailable. */ }
        if (!active) return;
        setProfileId(id);
        try {
          const hydrated = isCloudUser(id) ? await loadCloudProfile(id) : await loadGuestProfile(id);
          if (active && !sending.current) setProfile(hydrated || emptyProfile);
        } catch { /* Chat remains usable without a saved profile. */ }
      } catch { /* Storage may be unavailable. */ }
    })();
    return () => { active = false; };
  }, []);
  useEffect(() => { if (isCloudUser(profileId)) loadCloudPurchases().then(setPurchaseHistory).catch(() => {}); }, [profileId]);
  const send = async () => {
    const text = input.trim();
    if (!text || sending.current || !profileId) return;
    sending.current = true;
    let next: Message[] = messages;
    const append = (message: Message) => {
      next = [...next, message].slice(-ADVISOR_HISTORY_LIMIT);
      rememberAdvisorHistory(profileId, next);
      setMessages(next);
    };
    append({ id: `${Date.now()}u`, from: 'user', text });
    setInput('');
    setLoading(true);
    const showNotice = (notice: string) => append({ id: `${Date.now()}e`, from: 'nova', text: notice });
    try {
      let endpoint: string;
      try { endpoint = apiEndpoint('/api/scent-advisor'); }
      catch {
        showNotice('ရနံ့အကြံပေး API လိပ်စာ မသတ်မှတ်ရသေးပါ။ [API_CONFIG]');
        return;
      }
      let res: Response;
      try {
        res = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profileId, message: text, profile, purchaseHistory, history: messages.slice(-10) }),
        });
      } catch {
        showNotice('ရနံ့အကြံပေးနှင့် ချိတ်ဆက်မရပါ။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ပြီး ပြန်ကြိုးစားပါ။ [NETWORK]');
        return;
      }
      // HTTP status takes precedence even when a proxy returns HTML instead of JSON.
      if (!res.ok) {
        showNotice(`ရနံ့အကြံပေး ဆာဗာမှ တောင်းဆိုမှု မအောင်မြင်ပါ။ ခဏနေ ပြန်ကြိုးစားပါ။ [HTTP ${res.status}]`);
        return;
      }
      let body: string;
      try { body = await res.text(); }
      catch {
        showNotice('ရနံ့အကြံပေး၏ အဖြေကို လက်ခံစဉ် ချိတ်ဆက်မှု ပြတ်တောက်သွားပါသည်။ ပြန်ကြိုးစားပါ။ [NETWORK]');
        return;
      }
      let data: unknown;
      try { data = JSON.parse(body); }
      catch {
        showNotice('ရနံ့အကြံပေး ဆာဗာ၏ အဖြေသည် JSON ပုံစံ မမှန်ပါ။ ခဏနေ ပြန်ကြိုးစားပါ။ [INVALID_JSON]');
        return;
      }
      if (!isAdvisorResponse(data)) {
        showNotice('ရနံ့အကြံပေး ဆာဗာ၏ အဖြေပုံစံ မမှန်ပါ။ ခဏနေ ပြန်ကြိုးစားပါ။ [INVALID_RESPONSE]');
        return;
      }
      const nextProfile = data.profile || profile;
      const { reply, recommendations } = data;
      // Show a valid reply and retain this session's profile before attempting persistence.
      setProfile(nextProfile);
      append({ id: `${Date.now()}n`, from: 'nova', text: reply, recommendations: recommendations || [] });
      if (isCloudUser(profileId)) {
        try { await saveCloudProfile(profileId, nextProfile); }
        catch { /* Do not discard a valid advisor reply on cloud sync failure. */ }
      } else {
        try { await AsyncStorage.setItem(guestProfileKey(profileId), JSON.stringify(nextProfile)); }
        catch {
          showNotice('အဖြေရရှိပါပြီ။ သို့သော် ရနံ့နှစ်သက်မှုကို ဤစက်တွင် မသိမ်းနိုင်ပါ။ နောက်တစ်ကြိမ် ဖွင့်လျှင် မမှတ်မိနိုင်ပါ။ [LOCAL_PROFILE_SAVE]');
        }
      }
    } finally { sending.current = false; setLoading(false); }
  };
  return <SafeAreaView style={s.advisor}><View style={s.advisorHead}><View style={s.agentHeaderIdentity}><LivingNovaAgent size={48} thinking={loading} /><View><Text style={s.eyebrow}>NOVA ရနံ့အကြံပေး</Text><Text style={s.heading}>NOVA AI Agent</Text></View></View><Text style={s.online}>{loading ? 'စဉ်းစားနေပါတယ်…' : 'NOVA AI'}</Text></View><ScrollView contentContainerStyle={s.chat}><ProfileMemory profile={profile} />{messages.map(m => <View key={m.id} style={m.from === 'nova' ? s.agentMessageRow : s.customerMessageRow}>{m.from === 'nova' ? <Image source={require('./assets/nova-ai-robot.jpg')} style={s.agentAvatar} resizeMode="contain" accessibilityLabel="NOVA AI Agent" /> : null}<View style={[s.bubble, m.from === 'user' && s.userBubble, m.from === 'nova' && s.agentSpeechBubble]}><Text style={[s.bubbleText, m.from === 'user' && s.userText]}>{m.text}</Text>{m.from === 'nova' && /Live Board/.test(m.text) && <Pressable accessibilityRole="button" onPress={openBoard} style={s.boardButton}><Text style={s.boardButtonText}>Live Board ကြည့်မယ် →</Text></Pressable>}{m.recommendations?.length ? <RecommendationStrip items={m.recommendations} pick={pick} /> : null}</View></View>)}{loading && <View style={s.bubble}><Text style={s.bubbleText}>သင့်မေးခွန်းကို ဖြေနေပါတယ်…</Text></View>}</ScrollView><View style={s.composer}><TextInput value={input} onChangeText={setInput} accessibilityLabel="NOVA ကို စာပို့ရန်" placeholder="ရနံ့အကြောင်း မေးလိုက်ပါ…" placeholderTextColor="#9C968D" style={s.input} onSubmitEditing={send} returnKeyType="send" editable={!loading}/><Pressable accessibilityRole="button" accessibilityLabel="စာပို့ရန်" disabled={loading || !input.trim() || !profileId} onPress={send} style={s.send}><Text style={s.sendText}>↑</Text></Pressable></View></SafeAreaView>;
}
function Profile({ onSignOut }: { onSignOut: () => void }) {
  const [profile, setProfile] = useState<FragranceProfile>(emptyProfile);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportError, setSupportError] = useState('');
  const openSupport = async (url: string, contact: string) => {
    setSupportError('');
    try {
      await Linking.openURL(url);
    } catch {
      setSupportError(`Unable to open this link. You can reach NOVA at ${contact}.`);
    }
  };
  useEffect(() => { getProfileId().then(async id => { try { if (isCloudUser(id)) setProfile((await loadCloudProfile(id)) || emptyProfile); else { setProfile(await loadGuestProfile(id)); } } catch {} }); }, []);
  const families = advisorTags(profile.favoriteFamilies);
  const notes = advisorTags(profile.preferredNotes).filter(note => !families.includes(note));
  const groups = [['နှစ်သက်တဲ့ ရနံ့အုပ်စု', families], ...(notes.length ? [['နှစ်သက်တဲ့ ရနံ့', notes] as const] : []), ['သုံးလေ့ရှိတဲ့ အချိန်', advisorTags(profile.occasions)], ['မကြိုက်တဲ့ ရနံ့', advisorTags(profile.dislikes)]] as const;
  return <ScrollView contentContainerStyle={s.page}><View style={s.profileTop}><View style={s.largeAvatar}><Text style={s.largeAvatarText}>N</Text></View><Text style={s.profileName}>NOVA ဧည့်သည်</Text><Text style={s.profileSub}>သင်ကြိုက်တဲ့ ရနံ့တွေကို ဒီမှာ ကြည့်နိုင်ပါတယ်။</Text></View><View style={s.profileMemory}><Text style={s.profileMemoryKicker}>သင့်ရနံ့ Profile</Text><Text style={s.profileMemoryTitle}>သင်နှစ်သက်တဲ့ ရနံ့များ</Text><Text style={s.profileMemoryCopy}>NOVA ကို သင့်ရနံ့အကြိုက် ပြောပြလို့ရပါတယ်။</Text></View>{groups.map(([label, values]) => <View key={label} style={s.profileRow}><Text style={s.profileRowLabel}>{label}</Text><Text style={s.profileRowValue}>{values.length ? values.join(' · ') : 'မသတ်မှတ်ရသေးပါ'}</Text></View>)}
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: supportOpen }}
      onPress={() => setSupportOpen(!supportOpen)}
      style={s.menu}
    >
      <Text style={s.menuText}>◌  ဆိုင်နဲ့ ဆက်သွယ်မယ်</Text>
      <Text style={s.chevron}>{supportOpen ? '⌄' : '›'}</Text>
    </Pressable>
    {supportOpen && <>
      <Pressable accessibilityRole="link" onPress={() => openSupport('tel:+959668781312', '09668781312')} style={s.menu}>
        <Text style={s.menuText}>Phone · 09668781312</Text><Text style={s.chevron}>›</Text>
      </Pressable>
      
      <Pressable accessibilityRole="link" onPress={() => openSupport('viber://chat?number=%2B959668781312', '09668781312')} style={s.menu}><Text style={s.menuText}>Viber · 09668781312</Text><Text style={s.chevron}>›</Text></Pressable>
      <Pressable accessibilityRole="link" onPress={() => openSupport('https://t.me/Nova_266', '@Nova_266')} style={s.menu}>
        <Text style={s.menuText}>Telegram · @Nova_266</Text><Text style={s.chevron}>›</Text>
      </Pressable>
      {supportError ? <Text accessibilityRole="alert" style={s.profileSub}>{supportError}</Text> : null}
    </>}

    <Pressable onPress={onSignOut} style={s.menu}><Text style={[s.menuText, { color: '#A35F4B' }]}>↪  ထွက်မယ်</Text><Text style={s.chevron}>›</Text></Pressable></ScrollView>;
}
function AuthScreen({ onAuth }: { onAuth: (session: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login'); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submit = async () => {
    if (submittingRef.current) return;
    setError('');
    if (!supabase) { setError('Account login is not configured yet. You can continue as a guest.'); return; }
    if (!email.trim() || password.length < 6) { setError('Enter an email and a password with at least 6 characters.'); return; }
    submittingRef.current = true; setSubmitting(true);
    try {
      const result = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (result.data.session) {
        await AsyncStorage.removeItem('@nova/local-session');
        onAuth(result.data.session.user.id);
      } else setError('Check your email to confirm your account, then log in.');
    } catch (error: any) { setError(error?.message || 'Unable to sign in. Please try again.'); }
    finally { submittingRef.current = false; setSubmitting(false); }
  };
  const continueGuest = async () => {
    if (submittingRef.current) return;
    try { const identity = await getProfileId(); await AsyncStorage.setItem('@nova/local-session', identity); onAuth(identity); }
    catch { setError('Unable to save your guest session. Please try again.'); }
  };
  return <SafeAreaView className="flex-1 bg-nova-cream"><ScrollView contentContainerClassName="items-center px-7 pb-12 pt-14" showsVerticalScrollIndicator={false}><View className="h-16 w-16 items-center justify-center rounded-full bg-nova-ink shadow-lg"><Text className="text-3xl font-bold text-nova-gold">N</Text></View><Text className="mt-4 text-lg font-bold tracking-[6px] text-nova-ink">NOVA</Text><Text className="mt-2 text-center text-[15px] text-nova-clay">A more personal way to wear fragrance.</Text><View className="mt-9 w-full rounded-[24px] border border-[#EFE7DD] bg-nova-paper p-6 shadow-xl"><Text className="text-[25px] font-semibold text-nova-ink">{mode === 'login' ? 'Welcome back.' : 'Create your scent space.'}</Text><Text className="mt-2 text-sm leading-5 text-nova-muted">{mode === 'login' ? 'Continue your fragrance journey.' : 'Your preferences will shape every recommendation.'}</Text><TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#A39A91" keyboardType="email-address" autoCapitalize="none" className="mt-5 rounded-xl bg-[#F3EEE7] px-4 py-3.5 text-[15px] text-nova-ink"/><TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#A39A91" secureTextEntry className="mt-2 rounded-xl bg-[#F3EEE7] px-4 py-3.5 text-[15px] text-nova-ink"/><Pressable onPress={submit} disabled={submitting} className="mt-4 items-center rounded-xl bg-nova-ink py-4 active:opacity-80"><Text className="text-[15px] font-bold text-[#F7EEE3]">{submitting ? 'Please wait…' : mode === 'login' ? 'Log in  →' : 'Create account  →'}</Text></Pressable><View className="mt-5 flex-row justify-center"><Text className="text-sm text-nova-muted">{mode === 'login' ? 'New to NOVA?' : 'Already have an account?'}</Text><Pressable onPress={() => setMode(mode === 'login' ? 'signup' : 'login')}><Text className="text-sm font-bold text-nova-clay">{mode === 'login' ? ' Create account' : ' Log in'}</Text></Pressable></View></View>{error ? <Text className="mt-4 text-center text-[13px] leading-4 text-[#A35F4B]">{error}</Text> : null}<Pressable onPress={continueGuest}><Text className="mt-6 text-[15px] font-bold text-nova-clay">Continue as guest for now</Text></Pressable><Text className="mt-3 text-center text-[12px] text-[#B3ABA2]">Guest preferences stay on this device. Signed-in profiles sync when configured.</Text></ScrollView></SafeAreaView>;
}
function Detail({ p, close, promotion = false }: { p: Product; close: () => void; promotion?: boolean }) {
  const content = useStorefrontMedia()?.find(row => row.kind === 'product' && row.id === p.id);
  // Correct known stale descriptions without removing the other approved NV profile copy.
  const hasMasterCorrection = p.id === 'NV-029' || p.id === 'NV-032';
  const scentDescription = (hasMasterCorrection ? null : content?.scent_description) ?? p.bioMyanmar ?? p.family;
  const [name, setName] = useState(''); const [phone, setPhone] = useState('');
  const [address, setAddress] = useState(''); const [quantity, setQuantity] = useState('1');
  const [size, setSize] = useState<BottleSize | null>('10ml');
  const [sending, setSending] = useState(false); const sendingRef = useRef(false);
  const [orderStatus, setOrderStatus] = useState('');
  const [discountOffer, setDiscountOffer] = useState({ enabled: false, percent: 0 });
  const idempotencyKeyRef = useRef('');
  useEffect(() => {
    let active = true;
    (async () => { try { if (Platform.OS !== 'web' && !API_URL) return; const response = await fetch(apiEndpoint('/api/current-discount')); if (!response.ok) return; const setting = await response.json(); if (active && setting.enabled === true && Number.isFinite(Number(setting.percent))) setDiscountOffer({ enabled: true, percent: Math.max(0, Math.min(100, Number(setting.percent))) }); } catch { /* Keep the safe no-discount estimate if Preview settings are unavailable. */ } })();
    return () => { active = false; };
  }, []);
  const amount = Number(quantity);
  const validQuantity = Number.isInteger(amount) && amount >= 1 && amount <= 99;
  const unitPrice = size ? shopPricing.sizes[size] : null;
  const total = unitPrice !== null && validQuantity ? unitPrice * amount : null;
  const discountPercent = discountOffer.enabled ? discountOffer.percent : 0;
  const discountAmount = total === null ? null : Math.round(total * discountPercent / 100);
  const codTotal = total === null || discountAmount === null ? null : total - discountAmount;
  const submitOrder = async () => {
    if (sendingRef.current) return;
    setOrderStatus('');
    if (!size) { setOrderStatus('10ml သို့မဟုတ် 30ml ကို ရွေးပေးပါ။'); return; }
    if (!validQuantity) { setOrderStatus('အရေအတွက်ကို 1 မှ 99 အတွင်း ကိန်းပြည့် ဖြည့်ပေးပါ။'); return; }
    if (!name.trim() || !phone.trim() || !address.trim()) { setOrderStatus('အမည်၊ ဖုန်းနံပါတ်နဲ့ ပို့ရမယ့်လိပ်စာ ဖြည့်ပေးပါ။'); return; }
    sendingRef.current = true; setSending(true);
    try {
      if (!idempotencyKeyRef.current) idempotencyKeyRef.current = `NOVA_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      const res = await fetch(apiEndpoint('/api/order-notification'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name.trim(), phone: phone.trim(), address: address.trim(), quantity: amount, size, promotion: promotion ? 'new-year' : undefined, paymentMethod: shopPricing.paymentMethod, idempotencyKey: idempotencyKeyRef.current, product: { id: p.id } }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.ok !== true) {
        setOrderStatus(res.status === 503 ? 'အော်ဒါလက်ခံစနစ် မချိတ်ဆက်ရသေးပါ။ အော်ဒါ မပို့ရသေးပါ။' : 'အော်ဒါပို့မှုကို အတည်မပြုနိုင်သေးပါ။ ချက်ချင်း ထပ်မပို့ဘဲ ဆိုင်နှင့် အတည်ပြုပေးပါ။');
        return;
      }
      if (data.orderNumber) {
        const discountText = Number(data.discountAmount) > 0 ? ` Discount ${data.discountPercent}%: −${money(Number(data.discountAmount))}.` : '';
        const notificationText = data.notificationSent === false && !data.duplicate ? ' The order is saved in the Preview queue, but its Telegram notice was not sent.' : '';
        setOrderStatus(`Order ${data.orderNumber} received. Subtotal ${money(Number(data.subtotal))}.${discountText} COD total ${money(Number(data.total))}.${notificationText}`);
      } else setOrderStatus('အော်ဒါတောင်းဆိုချက် ပို့ပြီးပါပြီ။ COD — အိမ်ရောက်ငွေချေပါ။');
      idempotencyKeyRef.current = '';
      setName(''); setPhone(''); setAddress(''); setQuantity('1'); setSize('10ml');
    } catch {
      setOrderStatus('ပို့မှုအခြေအနေကို အတည်မပြုနိုင်သေးပါ။ ထပ်မပို့ခင် ဆိုင်နှင့် စစ်ဆေးပေးပါ။');
    } finally { sendingRef.current = false; setSending(false); }
  };
  const field = { backgroundColor: '#FFFDF9', borderWidth: 1, borderColor: '#E6DDD3', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: '#102B62', fontSize: 15, marginTop: 9 } as const;
  return <SafeAreaView style={s.detail}><ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 35 }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Close order form" disabled={sending} onPress={close}><Text style={s.back}>‹ ပြန်သွားမယ် / ရေမွှေးပြောင်းရွေးမယ်</Text></Pressable>
    <View style={[s.detailVisual, { height: 180 }]}><Bottle p={p} /></View>
    <Text style={s.eyebrow}>{p.id} · {p.family.toUpperCase()}</Text><Text accessibilityRole="header" style={s.detailTitle}>{p.name}</Text>
    <Text style={s.detailNotes}>{wearLabel(p)}</Text>{scentDescription ? <Text style={s.detailDescription}>{scentDescription}</Text> : null}
    <Text style={s.detailMeta}>{p.category} · {p.brand} · Inspired by {p.originalReference}</Text>
    <Text style={{ color: '#946D25', fontSize: 13, fontWeight: '700', marginTop: 26 }}>မှာယူရန် · {p.id} — {p.name}</Text>
    {promotion ? <Text style={s.detailDescription}>နှစ်ကူးလက်ဆောင် · 10ml တစ်ပုလင်း + 2ml နှစ်ပုလင်း</Text> : <>
    <Text style={s.detailDescription}>ရေမွှေးအားလုံး {shopPricing.priceLabel} ပါ။</Text>
    <Text style={s.detailDescription}>အရွယ်အစား ရွေးပါ</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {(Object.keys(shopPricing.sizes) as BottleSize[]).map(option => <Pressable key={option} disabled={sending} accessibilityRole="radio" accessibilityState={{ checked: size === option }} accessibilityLabel={`Choose ${option}`} onPress={() => setSize(option)} style={[field, { minHeight: 44, backgroundColor: size === option ? '#E8C977' : '#FFFDF9' }]}><Text>{option} — {money(shopPricing.sizes[option])}</Text></Pressable>)}
    </View>
    </>}
    <Text style={s.fieldLabel}>အရေအတွက်</Text><TextInput accessibilityLabel="Quantity" editable={!sending} value={quantity} onChangeText={setQuantity} placeholder="အရေအတွက် (1–99)" keyboardType="number-pad" maxLength={3} style={field} />
    <Text style={s.fieldLabel}>မှာယူသူအမည်</Text><TextInput accessibilityLabel="Customer name" editable={!sending} value={name} onChangeText={setName} placeholder="မှာယူသူအမည်" autoComplete="name" maxLength={500} style={field} />
    <Text style={s.fieldLabel}>ဖုန်းနံပါတ်</Text><TextInput accessibilityLabel="Phone number" editable={!sending} value={phone} onChangeText={setPhone} placeholder="ဆက်သွယ်ရန် ဖုန်းနံပါတ်" autoComplete="tel" keyboardType="phone-pad" maxLength={500} style={field} />
    <Text style={s.fieldLabel}>ပို့ဆောင်ရန် လိပ်စာ</Text><TextInput accessibilityLabel="Delivery address" editable={!sending} value={address} onChangeText={setAddress} placeholder="ပို့ပေးရမယ့် လိပ်စာအပြည့်အစုံ" autoComplete="street-address" maxLength={500} multiline style={[field, { minHeight: 70, textAlignVertical: 'top' }]} />
    <View style={[field, { marginTop: 16 }]}>
      <Text>{p.id} — {p.name}</Text>
      {promotion && validQuantity && <Text>လက်ဆောင် · 2ml × {2 * amount} · အခမဲ့</Text>}
      <Text style={{ marginTop: 8 }}>{size ? `${size} · ${money(unitPrice!)} × ${validQuantity ? amount : '—'}` : 'အရွယ်အစား ရွေးပေးပါ။'}</Text>
      <Text style={{ marginTop: 8 }}>ကုန်ပစ္စည်းစုစုပေါင်း: {total === null ? '—' : money(total)}</Text>
      {discountPercent > 0 && discountAmount !== null ? <Text style={{ marginTop: 6, color: '#355F3C' }}>လျှော့ဈေး ({discountPercent}%): −{money(discountAmount)}</Text> : null}
      <Text accessibilityLiveRegion="polite" style={{ color: '#102B62', fontSize: 17, fontWeight: '700', marginTop: 8 }}>COD ပစ္စည်းစုစုပေါင်း: {codTotal === null ? '—' : money(codTotal)}</Text>
      <Text style={{ marginTop: 8 }}>ပို့ခ မပါသေးပါ။ ဆိုင်က အော်ဒါအတည်ပြုချိန်မှာ ပို့ခနဲ့ နောက်ဆုံးပေးရမယ့်ငွေကို ပြောပေးပါမယ်။</Text><Text style={{ marginTop: 8 }}>{shopPricing.paymentLabel}</Text>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Send COD order request" onPress={submitOrder} disabled={sending} style={[s.add, { marginTop: 16, alignItems: 'center', opacity: sending ? 0.6 : 1 }]}><Text style={s.addText}>{sending ? 'အော်ဒါပို့နေပါတယ်…' : 'အော်ဒါအတည်ပြုမယ် →'}</Text></Pressable>
    {orderStatus ? <Text accessibilityRole="alert" style={{ color: '#80583D', marginTop: 12, lineHeight: 22 }}>{orderStatus}</Text> : null}
  </ScrollView></SafeAreaView>;
}
function StorefrontApp() {
  const [incoming] = useState(() => Platform.OS === 'web' && typeof window !== 'undefined'
    ? scentLinkState(window.location.pathname, window.location.search)
    : { detail: null, query: '' });
  const [section] = useState(() => Platform.OS === 'web' ? new URLSearchParams(window.location.search).get('section') : null);
  const [tab, setTab] = useState<Tab>(() => incoming.query ? 'discover' : section === 'live-board' ? 'board' : 'home');
  const [collection, setCollection] = useState<CollectionState>(() => ({ query: incoming.query, category: 'All', savedOnly: false }));
  const [advisorPrompt, setAdvisorPrompt] = useState('');
  const [promoOpen, setPromoOpen] = useState(() => Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === promotionPath);
  const openPromotion = () => {
    if (Platform.OS === 'web') window.location.assign(promotionPath);
    else setPromoOpen(true);
  };
  const closePromotion = () => {
    if (Platform.OS === 'web') window.location.assign('/');
    else setPromoOpen(false);
  };
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [samplesAvailable, setSamplesAvailable] = useState(false);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch(apiEndpoint('/api/storefront-media?view=samples'));
        const body = response.ok ? await response.json() : {};
        if (active) setSamplesAvailable(Boolean(body.campaign));
      } catch { if (active) setSamplesAvailable(false); }
    };
    void load();
    const timer = setInterval(load, 30000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  useEffect(() => {
    if (section === 'sample' && samplesAvailable) setSamplesOpen(true);
  }, [section, samplesAvailable]);
  const ask = (prompt: string) => { setAdvisorPrompt(prompt); setTab('advisor'); };
  const navigate = (next: Tab) => { if (next === 'advisor') setAdvisorPrompt(''); if (next === 'home' && tab !== 'home') setCollection({ query: '', category: 'All', savedOnly: false }); setTab(next); };
  const [selected, setSelected] = useState<Product | null>(null);
  const linkedProduct = products.find(p => p.id === incoming.detail);
  const pickProduct = (p: Product) => {
    const path = scentPath(p.id);
    if (Platform.OS === 'web' && path) window.location.assign(path);
    else setSelected(p);
  };
  const [session, setSession] = useState<string | null>(null);
  const [booting, setBooting] = useState(true);
  useEffect(() => {
    let active = true;
    const subscription = supabase?.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(previous => nextSession?.user.id || (previous?.startsWith('guest_') ? previous : null));
    }).data.subscription;
    (async () => {
      try {
        const cloudSession = supabase ? (await supabase.auth.getSession()).data.session : null;
        const localSession = await AsyncStorage.getItem('@nova/local-session');
        if (active) setSession(cloudSession?.user.id || (localSession?.startsWith('guest_') ? localSession : null));
      } catch { if (active) setSession(null); }
      finally { if (active) setBooting(false); }
    })();
    return () => { active = false; subscription?.unsubscribe(); };
  }, []);
  if (promoOpen) return <PromotionOrder close={closePromotion} />;
  if (linkedProduct) return <Detail p={linkedProduct} close={() => window.location.assign('/?q=' + encodeURIComponent(linkedProduct.id))} />;
  if (booting) return <SafeAreaView style={s.auth}><StatusBar style="dark" /></SafeAreaView>;
  const screen = tab === 'home' ? <Home openPromotion={openPromotion} go={navigate} pick={pickProduct} collection={collection} setCollection={setCollection} ask={ask} samplesAvailable={samplesAvailable} onApply={() => setSamplesOpen(true)} />
    : tab === 'discover' ? <Discover pick={pickProduct} collection={collection} setCollection={setCollection} />
    : tab === 'advisor' ? <Advisor pick={pickProduct} openBoard={() => navigate('board')} initialPrompt={advisorPrompt} />
    : tab === 'board' ? <ScrollView contentContainerStyle={s.homeContent}><Text accessibilityRole="header" style={s.heading}>Live Board · ဆိုင်ကြေညာချက်များ</Text><LiveShowcase go={navigate} heading /></ScrollView>
    : !session ? <AuthScreen onAuth={setSession} /> : <Profile onSignOut={async () => { if (supabase) await supabase.auth.signOut(); await AsyncStorage.removeItem('@nova/local-session'); setTab('home'); setSelected(null); setSession(null); }} />;
  return <SafeAreaView style={s.app}><StatusBar style={tab === 'home' ? 'light' : 'dark'} />{screen}
    <View style={s.nav}>{([['home', 'home', 'ပင်မ'], ['discover', 'search', 'ရနံ့များ'], ['advisor', null, 'အကြံပေး'], ['profile', 'profile', 'အကောင့်']] as const).map(([key, icon, label]) => <Pressable key={key} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: tab === key }} onPress={() => navigate(key)} style={s.navItem}>{icon ? <ShopIcon name={icon} size={24} color={tab === key ? '#102B62' : '#6B7280'} filled={key === 'home' && tab === key} /> : <LivingNovaAgent size={28} compact />}<Text style={[s.navLabel, tab === key && s.navActive]}>{label}</Text><View style={[s.navIndicator, tab === key && s.navIndicatorActive]} /></Pressable>)}
    </View>
    <Modal visible={samplesOpen} animationType="slide" onRequestClose={() => {}}>{samplesOpen ? <SampleCampaign close={() => setSamplesOpen(false)} /> : null}</Modal>
    <Modal visible={Boolean(selected)} animationType="slide" onRequestClose={() => {}}>{selected ? <Detail key={selected.id} p={selected} close={() => setSelected(null)} /> : null}</Modal>
  </SafeAreaView>;
}

export default function App() {
  const isAdminRoute = Platform.OS === 'web' && typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin';
  return <SafeAreaProvider>{isAdminRoute ? <AdminRoute /> : <StorefrontMediaProvider><FavoritesProvider><StorefrontApp /></FavoritesProvider></StorefrontMediaProvider>}</SafeAreaProvider>;
}

const s = StyleSheet.create({
boardButton: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 12, justifyContent: 'center', backgroundColor: '#FFF6E7', borderRadius: 10, marginVertical: 8, marginHorizontal: 10 },
boardButtonText: { color: '#102B62', fontWeight: '700' },
liveBoardTitle: { color: '#FFF9ED', fontWeight: '700', marginBottom: 6 },
fieldLabel: { color: '#102B62', fontWeight: '700', marginTop: 12 },

homeHeader: { backgroundColor: '#0C1F43', paddingHorizontal: 16, paddingTop: 5, paddingBottom: 15 },
scentSearch: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2DDD4', minHeight: 46, borderRadius: 25, paddingLeft: 15, paddingRight: 3, gap: 9 },
scentSearchDark: { borderColor: '#FFFFFF' },
scentSearchInput: { flex: 1, minWidth: 0, paddingVertical: 12, fontSize: 16, color: '#102B62' },
clearSearch: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
adviserTop: { flexDirection: 'row', alignItems: 'center' },
adviserTopStack: { flexDirection: 'column', alignItems: 'stretch' },
categoryTabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#E2DDD4', marginBottom: 14 },
categoryTab: { flex: 1, minHeight: 47, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
categoryTabActive: { borderBottomColor: '#C89933' },
categoryLabel: { color: '#727887', fontSize: 16 },
categoryLabelActive: { color: '#102B62', fontWeight: '700' },
savedFilter: { minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 22, gap: 5, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
savedFilterActive: { backgroundColor: '#F5EBD4' },
savedFilterText: { color: '#986E20', fontSize: 14, fontWeight: '600' },
cardLink: { flex: 1 },
favoriteButton: { position: 'absolute', top: 4, right: 4, minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFEE', borderRadius: 22 },
productBadge: { alignSelf: 'flex-start', backgroundColor: '#EDF0F6', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 1, marginBottom: 5 },
badgeWomen: { backgroundColor: '#F9E8EC' },
badgeUnisex: { backgroundColor: '#F4ECD9' },
productCode: { color: '#727A87', fontSize: 14, lineHeight: 20, letterSpacing: .3 },
priceLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 9, rowGap: 4, marginTop: 13 },
cardSize: { color: '#667080', fontSize: 14, borderLeftWidth: 1, borderLeftColor: '#D9D8D4', paddingLeft: 9 },
alternatePrice: { color: '#667080', fontSize: 13, lineHeight: 20, marginTop: 5 },
viewCollection: { alignItems: 'center', justifyContent: 'center', minHeight: 46, borderWidth: 1, borderColor: '#DAC79F', borderRadius: 24, marginTop: 18 },
viewCollectionText: { fontSize: 15, color: '#102B62', fontWeight: '600' },
collectionFootnote: { color: '#7A808C', fontSize: 13, textAlign: 'center', marginTop: 22 },
discoverPage: { paddingHorizontal: 16, paddingTop: 26, paddingBottom: 28 },
collectionEyebrow: { color: '#9C742C', fontSize: 12, letterSpacing: 1.6, fontWeight: '700', marginBottom: 5 },
discoverTitle: { fontSize: 30, color: '#102B62', fontWeight: '700', fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia', flexShrink: 1, marginBottom: 12 },
resultCount: { color: '#697382', fontSize: 14, lineHeight: 22, marginBottom: 12 },
storeNotice: { color: '#9E3F35', fontSize: 14, lineHeight: 23, marginBottom: 12 },
emptyScents: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6DFD3', padding: 22, borderRadius: 18, marginTop: 6 },
emptyTitle: { color: '#102B62', fontSize: 19, fontWeight: '700' },
emptyCopy: { color: '#697382', fontSize: 15, lineHeight: 26, marginTop: 8 },
emptyReset: { minHeight: 46, justifyContent: 'center', alignSelf: 'flex-start', marginTop: 10 },
emptyResetText: { color: '#946D25', fontSize: 15, fontWeight: '700' },
navIndicator: { height: 3, width: 32, borderRadius: 2, marginTop: 6, backgroundColor: 'transparent' },
navIndicatorActive: { backgroundColor: '#C89933' },
showcaseCard: { backgroundColor: '#0C1F43', overflow: 'hidden' },
showcaseControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 },
showcaseControl: { minHeight: 44, minWidth: 64, justifyContent: 'center', alignItems: 'center' },
showcaseControlText: { color: '#FFF9ED', fontSize: 14 },
homePage: { paddingBottom: 28 },
notice: { backgroundColor: '#102B62', paddingHorizontal: 16, paddingVertical: 8, minHeight: 34, flexDirection: 'row', alignItems: 'center', gap: 8 },
noticeLabel: { color: '#E8C977', fontSize: 10, letterSpacing: 1.2, fontWeight: '800', flexShrink: 1 },
noticeCopy: { color: '#FFF9ED', fontSize: 12, lineHeight: 20, flex: 1 },
homeContent: { paddingHorizontal: 16, paddingTop: 14 },
brandRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 77, paddingBottom: 10 },
brandLogo: { width: 108, height: 70 },
brandActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
brandAccount: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: '#B79449', backgroundColor: '#172F55', alignItems: 'center', justifyContent: 'center' },
brandAccountText: { color: '#FFF9ED', fontSize: 13, fontWeight: '700' },
hero: { minHeight: 224, backgroundColor: '#102B62', borderRadius: 20, padding: 18, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
heroCopyBlock: { flex: 1, zIndex: 1 },
heroKicker: { color: '#E8C977', fontSize: 10, letterSpacing: 1.4, fontWeight: '800' },
heroTitle: { color: '#FFF9ED', fontSize: 28, lineHeight: 31, fontWeight: '600', marginTop: 9, letterSpacing: -.4 },
heroCopy: { color: '#E3E7EF', fontSize: 13, lineHeight: 22, marginTop: 10, maxWidth: 190 },
heroImage: { width: '42%', maxWidth: 148, height: 168, marginRight: -12, marginLeft: -5 },
heroStack: { minHeight: 0, flexDirection: 'column', alignItems: 'stretch' },
heroCopyStack: { width: '100%' },
heroImageStack: { width: '100%', maxWidth: 230, height: 150, alignSelf: 'center', marginTop: 4, marginRight: 0, marginLeft: 0 },
heroButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: '#E8C977', marginTop: 13 },
heroButtonText: { color: '#102B62', fontSize: 13, fontWeight: '800' },
adviserCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 13, marginBottom: 22, borderWidth: 1, borderColor: '#E6DFD3', shadowColor: '#102B62', shadowOpacity: .06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
adviserWords: { flex: 1, minWidth: 0, paddingLeft: 11 },
adviserKicker: { color: '#946D25', fontSize: 10, letterSpacing: 1.1, fontWeight: '800' },
adviserTitle: { color: '#102B62', fontSize: 21, lineHeight: 27, fontWeight: '700', fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia' },
adviserCopy: { color: '#677080', fontSize: 15, lineHeight: 22, marginTop: 3 },
adviserChips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, rowGap: 6, marginTop: 9 },
adviserChip: { minHeight: 36, paddingHorizontal: 9, borderRadius: 18, justifyContent: 'center', backgroundColor: '#FFFDFA', borderWidth: 1, borderColor: '#DCC79C' },
adviserChipText: { color: '#3E4B60', fontSize: 14 },
robotFrame: { width: 82, minHeight: 100, overflow: 'hidden', justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF' },
agentEyelid: { position: 'absolute', backgroundColor: '#244A8B', borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
agentClosedEye: { width: '74%', height: 1.5, backgroundColor: '#D9B96C', borderRadius: 3 },
agentThinkingGlow: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 2, borderColor: '#D7AD56', borderRadius: 16 },
agentHeaderIdentity: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
robotImage: { width: '100%', height: '100%' },
adviserCardStack: { alignItems: 'stretch' },
adviserWordsStack: { width: '100%', paddingRight: 0 },
robotFrameStack: { width: '100%', height: 150, marginBottom: 12 },
adviserCta: { minHeight: 44, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginTop: 11, borderRadius: 24, backgroundColor: '#102B62' },
adviserCtaText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700', letterSpacing: .2 },
sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 },
sectionTitle: { color: '#102B62', fontSize: 27, lineHeight: 35, fontWeight: '700', flexShrink: 1, fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia' },
sectionSub: { color: '#9B968E', fontSize: 13, marginTop: 4 },
seeAllButton: { minHeight: 44, justifyContent: 'center', paddingLeft: 8 },
seeAll: { color: '#946D25', fontWeight: '800', fontSize: 13 },
rowList: { gap: 12, paddingBottom: 10 },
card: { backgroundColor: '#FFFFFF', borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: '#ECE8E0', shadowColor: '#102B62', shadowOpacity: .05, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
productImage: { height: 162, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', position: 'relative', paddingTop: 8 },
cardTag: { fontSize: 12, lineHeight: 18, color: '#344766', fontWeight: '700', textTransform: 'uppercase', letterSpacing: .4 },
heart: { position: 'absolute', right: 10, top: 7, color: '#716A62', fontSize: 21 },
cardBody: { padding: 12, paddingTop: 3, flex: 1 },
productName: { color: '#102B62', fontSize: 20, lineHeight: 25, fontWeight: '700', marginTop: 2, fontFamily: Platform.OS === 'android' ? 'serif' : 'Georgia' },
price: { color: '#A5771F', fontWeight: '700', fontSize: 17 },
family: { color: '#697382', fontSize: 14, lineHeight: 21, marginTop: 4 },
notes: { color: '#B1AAA1', fontSize: 11, marginTop: 6 },
bottleWrapSmall: { height: 152, width: '100%', paddingHorizontal: 8, justifyContent: 'center' },
productPhotoSmall: { width: '100%', height: 150, borderRadius: 6 },
capSmall: { width: 26, height: 23 },
bottleSmall: { width: 52, height: 78, borderRadius: 6 },
bottleMarkSmall: { fontSize: 20 },
app: { flex: 1, width: '100%', maxWidth: 760, alignSelf: 'center', backgroundColor: '#FBF9F5' },
page: { padding: 24, paddingBottom: 110 },
top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 26 },
eyebrow: { fontSize: 12, letterSpacing: 2, color: '#946D25', fontWeight: '700' },
heading: { color: '#102B62', fontSize: 25, fontWeight: '500', marginTop: 6, letterSpacing: -1 },
avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#102B62', justifyContent: 'center', alignItems: 'center' },
avatarText: { color: '#E7C99D', fontSize: 18, fontWeight: '700' },
heroGlow: { position: 'absolute', right: -35, top: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: '#6E4934', opacity: .7 },
aiKicker: { color: '#D8B768', fontSize: 10, fontWeight: '700', letterSpacing: 2 },
row: { flexDirection: 'row', justifyContent: 'space-between' },
productRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 },
bottleWrap: { alignItems: 'center', justifyContent: 'flex-end', height: 178 },
productPhoto: { width: 190, height: 178, borderRadius: 12 },
cap: { width: 39, height: 34, borderTopLeftRadius: 4, borderTopRightRadius: 4, opacity: .95 },
bottle: { width: 75, height: 112, borderRadius: 7, justifyContent: 'center', alignItems: 'center', shadowColor: '#5A3E2C', shadowOpacity: .18, shadowRadius: 8, elevation: 4 },
shine: { position: 'absolute', left: 9, top: 10, width: 9, height: 78, borderRadius: 4, backgroundColor: '#FFF', opacity: .22 },
bottleMark: { color: '#6D4C3A', fontSize: 28, fontWeight: '300', fontFamily: 'serif' },
bottleWord: { color: '#6D4C3A', fontSize: 7, letterSpacing: 2, marginTop: 4 },
editCard: { backgroundColor: '#F0E7D4', borderRadius: 20, padding: 20, minHeight: 170, flexDirection: 'row', overflow: 'hidden' },
editTitle: { color: '#382B24', fontSize: 20, fontWeight: '600', marginTop: 8 },
editCopy: { color: '#7D6B5D', fontSize: 14, lineHeight: 22, marginTop: 8, maxWidth: 215 },
link: { color: '#93623D', fontSize: 14, fontWeight: '700', marginTop: 15 },
orb: { width: 85, height: 85, borderRadius: 43, backgroundColor: '#BE936D', alignItems: 'center', justifyContent: 'center', marginTop: 28, marginRight: -20 },
orbText: { color: '#FAE9CE', fontSize: 34 },
intro: { color: '#766F67', lineHeight: 24, fontSize: 16, marginBottom: 20 },
search: { fontSize: 28, color: '#7E756D' },
filters: { gap: 7, paddingTop: 12, paddingBottom: 8 },
filter: { minHeight: 38, justifyContent: 'center', paddingHorizontal: 13, borderRadius: 20, borderWidth: 1, borderColor: '#E3DDD2', backgroundColor: '#FFFFFF' },
filterOn: { backgroundColor: '#102B62', borderColor: '#102B62' },
filterText: { color: '#657083', fontSize: 14 },
filterTextOn: { color: '#F7EEE3', fontWeight: '700' },
grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
gridSingle: { justifyContent: 'flex-start' },
advisor: { flex: 1, backgroundColor: '#FBF7EF' },
advisorHead: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
online: { color: '#6D8B6F', fontSize: 12, letterSpacing: 1, fontWeight: '700' },
chat: { padding: 18, paddingTop: 10, gap: 13, paddingBottom: 30 },
agentMessageRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, alignSelf: 'flex-start', maxWidth: '100%' },
customerMessageRow: { alignSelf: 'flex-end', maxWidth: '88%' },
agentAvatar: { width: 42, height: 48, borderRadius: 12, backgroundColor: '#F2E9DA' },
agentSpeechBubble: { flexShrink: 1, maxWidth: '82%' },
bubble: { backgroundColor: '#F2EBDD', padding: 15, borderRadius: 18, borderBottomLeftRadius: 4, maxWidth: '88%' },
userBubble: { backgroundColor: '#102B62', alignSelf: 'flex-end', borderBottomLeftRadius: 18, borderBottomRightRadius: 4 },
bubbleText: { color: '#263D67', fontSize: 16, lineHeight: 25 },
userText: { color: '#F7EEE3' },
composer: { flexDirection: 'row', padding: 14, borderTopWidth: 1, borderTopColor: '#E6E0D7', backgroundColor: '#FFFCF7', alignItems: 'center' },
input: { flex: 1, paddingHorizontal: 15, paddingVertical: 12, color: '#102B62', backgroundColor: '#F3EEE7', borderRadius: 24, fontSize: 15 },
send: { width: 43, height: 43, borderRadius: 22, marginLeft: 8, backgroundColor: '#946D25', alignItems: 'center', justifyContent: 'center' },
sendText: { color: 'white', fontSize: 22 },
memoryCard: { backgroundColor: '#F0E7D4', borderRadius: 18, padding: 16, marginBottom: 14 },
memoryTitleRow: { flexDirection: 'row', justifyContent: 'space-between' },
memoryTitle: { color: '#102B62', fontSize: 17, fontWeight: '700' },
memorySpark: { color: '#946D25', fontSize: 18 },
memoryCopy: { color: '#796B60', fontSize: 14, lineHeight: 22, marginTop: 6 },
chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
chip: { backgroundColor: '#F8F1E8', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 5 },
chipText: { color: '#8E6445', fontSize: 12, fontWeight: '600' },
memoryMeta: { color: '#967457', fontSize: 15, marginTop: 9 },
profileMemory: { backgroundColor: '#102B62', borderRadius: 20, padding: 20, marginBottom: 20 },
profileMemoryKicker: { color: '#D8B768', fontSize: 12, letterSpacing: 1.5, fontWeight: '700' },
profileMemoryTitle: { color: '#FFF9F1', fontSize: 22, fontWeight: '500', marginTop: 10 },
profileMemoryCopy: { color: '#C5BDB4', fontSize: 14, lineHeight: 22, marginTop: 8 },
profileRow: { backgroundColor: '#FFFDF9', borderBottomWidth: 1, borderBottomColor: '#F0ECE6', padding: 15 },
profileRowLabel: { color: '#8E867E', fontSize: 13 },
profileRowValue: { color: '#3F3831', fontSize: 15, marginTop: 5 },
auth: { flex: 1, backgroundColor: '#FBF7EF' },
authContent: { padding: 28, alignItems: 'center', paddingTop: 56 },
authLogo: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#102B62', alignItems: 'center', justifyContent: 'center' },
authLogoText: { color: '#E7C99D', fontSize: 28, fontWeight: '700' },
authBrand: { color: '#102B62', fontSize: 19, letterSpacing: 6, fontWeight: '700', marginTop: 15 },
authTagline: { color: '#946D25', fontSize: 15, marginTop: 8, textAlign: 'center' },
authPanel: { alignSelf: 'stretch', backgroundColor: '#FFFDF9', borderRadius: 22, padding: 22, marginTop: 38 },
authTitle: { color: '#102B62', fontSize: 24, fontWeight: '600' },
authSub: { color: '#958C83', fontSize: 14, lineHeight: 22, marginTop: 7, marginBottom: 20 },
authInput: { backgroundColor: '#F3EEE7', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: '#102B62', fontSize: 15, marginBottom: 10 },
authButton: { backgroundColor: '#102B62', borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
authButtonText: { color: '#F7EEE3', fontSize: 15, fontWeight: '700' },
authSwitch: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
authSwitchText: { color: '#958C83', fontSize: 14 },
authLink: { color: '#946D25', fontSize: 14, fontWeight: '700' },
guestLink: { color: '#946D25', fontSize: 15, fontWeight: '700', marginTop: 25 },
authError: { color: '#A35F4B', fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 16 },
localNote: { color: '#B3ABA2', fontSize: 12, marginTop: 14, textAlign: 'center' },
profileTop: { alignItems: 'center', paddingVertical: 35 },
largeAvatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: '#102B62', alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
largeAvatarText: { color: '#E7C99D', fontSize: 34, fontWeight: '700' },
profileName: { fontSize: 20, color: '#102B62', fontWeight: '600' },
profileSub: { color: '#9C958C', marginTop: 7 },
menu: { backgroundColor: '#FFFDF9', padding: 19, borderBottomWidth: 1, borderBottomColor: '#F0ECE6', flexDirection: 'row', justifyContent: 'space-between' },
menuText: { color: '#4D4640', fontSize: 16 },
chevron: { color: '#B4ACA2', fontSize: 22 },
nav: { flexShrink: 0, minHeight: 76, backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#EAE6DE', flexDirection: 'row', justifyContent: 'space-around', paddingTop: 8, paddingBottom: 5 },
navItem: { alignItems: 'center', justifyContent: 'center', minWidth: 0, minHeight: 60, flex: 1, paddingHorizontal: 2 },
navIcon: { color: '#6E7785', fontSize: 22, height: 28 },
navLabel: { color: '#697382', fontSize: 12, marginTop: 4, textAlign: 'center', flexShrink: 1 },
navActive: { color: '#102B62', fontWeight: '700' },
pressed: { opacity: .78 },
detail: { flex: 1, padding: 24, backgroundColor: '#FBF7EF' },
back: { color: '#8F694A', fontSize: 16, marginBottom: 15 },
detailVisual: { height: 340, backgroundColor: '#EDE3D5', borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 25 },
detailTitle: { fontSize: 32, color: '#102B62', fontWeight: '500', marginTop: 8 },
detailNotes: { color: '#946D25', fontSize: 16, marginTop: 8 },
detailDescription: { color: '#7F776E', fontSize: 16, lineHeight: 26, marginTop: 23, maxWidth: 320 },
detailMeta: { color: '#946D25', fontSize: 13, lineHeight: 21, marginTop: 12, maxWidth: 320 },
detailBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 35 },
detailPrice: { color: '#102B62', fontSize: 24, fontWeight: '600' },
add: { backgroundColor: '#102B62', borderRadius: 24, paddingVertical: 14, paddingHorizontal: 21 },
addText: { color: '#F7EEE3', fontWeight: '700', fontSize: 14 }
});
