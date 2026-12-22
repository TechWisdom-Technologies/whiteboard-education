import { useState, useMemo, useEffect } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import { MegaMenu } from "@/components/public/MegaMenu";
import { PublicFooter } from "@/components/public/PublicFooter";
import { useTableData } from "@/hooks/useSupabaseData";
import { universities as mockU, courses as mockC, accommodations as mockA } from "@/data/mockData";
import { getActiveIntake, generateSlug } from "@/lib/utils";
import { useCurrency } from "@/contexts/CurrencyContext";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  MapPin, BookOpen, GraduationCap, HelpCircle, Building, Clock,
  FileText, CheckCircle, Home as HomeIcon, Car, MapPinCheck,
  ChevronRight, Search, CalendarDays, Globe, DollarSign, RotateCcw,
  BedDouble, Building2, Phone, Mail, Layers,
  Wifi, Dumbbell, ShieldCheck, Footprints, ChevronLeft, Bus
} from "lucide-react";
import { toast } from "sonner";
import { useCourseCompare } from "@/contexts/CourseCompareContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mergePriorityUniversities, ALL_PRIORITY_UNIVERSITIES } from "@/lib/universityPriority";
import { STUDY_AREAS, matchesCourseDepartment, COURSE_LIST_SELECT, getCourseTuitionFee } from "@/lib/courseFilters";

const LOGOS: Record<string, string> = {
  "Multimedia University Malaysia (MMU)": "https://en.your-uni.com/assets/images/university/mmu-university.webp",
  "UCSI University Malaysia": "https://en.your-uni.com/assets/images/university/ucsi-university.webp",
  "Taylor's University Malaysia": "https://en.your-uni.com/assets/images/university/taylor-university-malaysia.webp",
  "APU University Malaysia": "https://en.your-uni.com/assets/images/university/apu-university.webp",
  "UNITEN University Malaysia": "https://en.your-uni.com/assets/images/university/uniten-university.webp",
  "City University Malaysia": "https://en.your-uni.com/assets/images/university/city-university.webp",
  "MAHSA University Malaysia": "https://en.your-uni.com/assets/images/university/mahsa-university.webp",
  "SEGi University Malaysia": "https://en.your-uni.com/assets/images/university/segi-university.webp",
  "INTI International University Malaysia": "https://en.your-uni.com/assets/images/university/inti-university.webp",
  "Sunway University": "https://en.your-uni.com/assets/images/university/sunway-university.webp",
  "HELP University Malaysia": "https://en.your-uni.com/assets/images/university/help-university.png",
  "MONASH University Malaysia": "https://en.your-uni.com/assets/images/university/monash-university.webp",
  "Nottingham University Malaysia": "https://en.your-uni.com/assets/images/university/nottingham-university.webp",
  "Universiti Putra Malaysia (UPM)": "https://en.your-uni.com/assets/images/university/upm-university.jpg",
  "UTM University Malaysia": "https://en.your-uni.com/assets/images/university/utm-university.webp",
  "Universiti Malaya (UM)": "https://en.your-uni.com/assets/images/university/universiti-malaya-um.png",
  "Swinburne University of Technology Sarawak": "https://en.your-uni.com/assets/images/university/swinburne-university-of-technology-malaysia.webp",
  "Tunku Abdul Rahman University of Management and Technology (TAR UMT)": "https://www.tarc.edu.my/images/tarumt-logo1.png?v=beyongEducation2",
};

const PAID_UNIS = ["Universiti Putra Malaysia (UPM)", "UTM University Malaysia", "UTeM University Malaysia"];

const CAMPUS_IMAGES: Record<string, string> = {
  "Multimedia University Malaysia (MMU)": "https://en.your-uni.com/assets/images/accommodation/8/Mutiara_Ville_@_Cyberjaya_202405221211_2.jpg",
  "UCSI University Malaysia": "https://www.ucsiinternationalschool.edu.my/sh/wp-content/uploads/sites/6/2021/08/About-The-School.png",
  "Taylor's University Malaysia": "https://www.easyuni.com/media/institution/photo/2016/11/17/thumbs/Taylors_5116.jpg.1024x683_q85.webp",
  "APU University Malaysia": "https://www.easyuni.com/media/institution/photo/2017/12/19/thumbs/APU_new_campus_sky3_preview.jpeg.600x400_q85_crop-scale.webp",
  "UNITEN University Malaysia": "https://i.ytimg.com/vi/xlaFIc9-GDE/maxresdefault.jpg",
  "City University Malaysia": "https://backend.studyfans.com/storage/media/Universities/main_image/2744/ba09kUzoog7K4WWfq0aJeBIXTNSG9AQr2wRcqw52.webp",
  "Cyberjaya University Malaysia (UoC)": "https://upload.wikimedia.org/wikipedia/commons/0/0b/Campus6.png",
  "MAHSA University Malaysia": "https://edufair.fsi.com.my/img/sponsor/97/resize/04f3aa33dddbdf46fbb3aa392abfded4.png",
  "UTP University Malaysia": "https://themalaysiavoice.com/wp-content/uploads/2023/07/UTP_Solar_Rooftop-scaled.jpg",
  "SEGi University Malaysia": "https://edufair.fsi.com.my/img/sponsor/20/cover_1530346726.jpeg",
  "Limkokwing University Malaysia": "https://www.msb-my.com/campus_images/Limkokwing_University_Malaysia_Selangor/image_4.jpg",
  "Infrastructure University Kuala Lumpur (IUKL)": "https://www.easyuni.com/media/institution/photo/2018/09/06/thumbs/Hostel_and_Block_A.jpg.1200x800_q85.webp",
  "INTI International University Malaysia": "https://www.easyuni.com/media/institution/photo/2012/10/04/inti_Sarawak.jpg",
  "UniKL University Malaysia": "https://www.ryugaku.or.jp/malaysia/image/unikl_img65.jpg",
  "Tunku Abdul Rahman University (UTAR)": "https://edufair.fsi.com.my/img/sponsor/16/cover_1695083511.jpeg",
  "Nottingham University Malaysia": "https://www.nottingham.ac.uk/About/Images-Multimedia/UNM-Trent-Building.jpg",
  "MONASH University Malaysia": "https://apply.emga.com.my/wp-content/uploads/2023/09/MONASH_UNIVERSITY_MALAYSIA-1-scaled-1.jpg",
  "International University of Malaya-Wales (IUMW)": "https://keystoneacademic-res.cloudinary.com/image/upload/f_auto/q_auto/g_auto/w_650/dpr_2.0/element/17/177916_DJI_0021_V21.jpg",
  "UTM University Malaysia": "https://news.utm.my/wp-content/uploads/2024/06/Featured-Image-NewsHub-1536x865.png",
  "UTeM University Malaysia": "https://www.utem.edu.my/images/slider/cache/68de67d9ab091884fd4e0e5f98534698/mainPicUTeM.jpg",
  "Lincoln University College": "https://en.your-uni.com/assets/images/university/46/Lincoln%20University.webp",
  "Sunway University": "https://apply.emga.com.my/wp-content/uploads/2024/01/SUNWAY-1.jpg",
  "Management and Science University (MSU)": "https://www.msu.edu.my/theme-2023/assets/uploads/2023/03/11-1600x800.webp",
  "Swinburne University of Technology Sarawak": "https://www.swinburne.edu.my/wp-content/uploads/2024/07/DJI_0061-scaled.jpg",
  "UTM SPACE University Malaysia": "https://en.your-uni.com/assets/images/university/50/UTMSPACE.webp",
  "Heriot-Watt University Malaysia Campus": "http://fteducation-bd.com/wp-content/uploads/2018/05/Heriot-Watt-University-Malaysia-2.jpg",
  "University of Southampton Malaysia": "https://www.ncuk.ac.uk/wp-content/uploads/2020/12/University-of-Southampton-Malaysia-Image-Gallery-2.jpg",
  "Curtin University Malaysia": "https://s43414.pcdn.co/study/wp-content/uploads/sites/2/2023/03/DSC01319_1_1-scaled-1.jpg",
  "Swinburne University of Technology Sarawak Campus": "https://www.swinburne.edu.my/wp-content/uploads/2016/03/SWINBURNE.jpg",
  "Xiamen University Malaysia Campus": "https://www.etawau.com/edu/UniversitiesBranch/Xiamen/XiamenUniversity_01b.jpg",
  "International Medical University (IMU)": "https://www.worldwidecolleges.com/wp-content/uploads/classified-listing/2025/02/IMU-1.jpg",
  "Universiti Geomatika Malaysia": "https://i0.wp.com/www.geomatika.edu.my/wp-content/uploads/2023/07/campus-ugm-lores.jpg?fit=1000%2C617&ssl=1",
  "NILAI University": "https://www.nilai.edu.my/sites/default/files/slide-item/image/2007.png",
  "University of Wollongong (UOW) Malaysia": "https://pxl-uoweduau.terminalfour.net/prod01/channel_3/assets/live-migration/www/images/content/groups/public/web/media/documents/mm/uow253477.jpg",
  "Newcastle University Medicine Malaysia (NUMed)": "https://www.easyuni.com/media/institution/photo/2021/12/08/thumbs/1_Featured_Photo__Microsite-Header.jpg.1150x500_q85.webp",
  "Universiti Malaya (UM)": "https://www.studymalaysiainfo.com/wp-content/uploads/2016/11/UM.jpg",
  "Kings University College Malaysia": "https://tse1.mm.bing.net/th/id/OIP.686TBPmG_4tkMEFIJyzI3QHaES?r=0&rs=1&pid=ImgDetMain&o=7&rm=3",
  "Binary University": "https://oktamam.com/wp-content/uploads/2023/05/binary-1024x768.jpg",
  "Tunku Abdul Rahman University of Management and Technology (TAR UMT)": "https://edufair.fsi.com.my/img/sponsor/2/cover_1667892130.jpeg",
};

type TabKey = "overview" | "courses" | "accommodation";

function levelColor(l: string) {
  const lc = l?.toLowerCase() || "";
  if (lc.includes("foundation") || lc.includes("diploma")) return "bg-blue-100 text-blue-700";
  if (lc.includes("bachelor")) return "bg-emerald-100 text-emerald-700";
  if (lc.includes("master")) return "bg-purple-100 text-purple-700";
  if (lc.includes("phd") || lc.includes("doctor")) return "bg-rose-100 text-rose-700";
  return "bg-gray-100 text-black";
}

function levelKey(dl: string) {
  const lc = dl?.toLowerCase() || "";
  if (lc.includes("foundation") || lc.includes("a-level")) return "Foundation";
  if (lc.includes("diploma")) return "Diploma";
  if (lc.includes("bachelor")) return "Bachelor";
  if (lc.includes("master")) return "Master";
  if (lc.includes("phd") || lc.includes("doctor")) return "PhD";
  return dl || "Other";
}

/* ── Field / category classification ────────────────────────────── */
const CATEGORY_ORDER = [
  "Computer Science & IT",
  "Business & Management",
  "Engineering & Applied Sciences",
  "Natural Sciences",
  "Social Sciences & Humanities",
  "Law & Legal Studies",
  "Art & Design",
  "Communication & Media",
  "Other Programs",
];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "Computer Science & IT": ["computer", "computing", "software", "information technology", "it ", "cyber", "data science", "data comm", "artificial intelligence", "game development", "information system", "security technology", "intelligent robotic", "business intelligence"],
  "Business & Management": ["business", "management", "commerce", "accounting", "finance", "marketing", "mba", "administration", "economics", "digital enterprise", "digital business"],
  "Engineering & Applied Sciences": ["engineering", "mechanical", "civil", "electrical", "electronic", "mechatronics", "robotics", "automation", "telecommunication"],
  "Natural Sciences": ["science", "mathematics", "physics", "chemistry", "biology", "actuarial", "statistics", "pharmacy", "medical", "biomedical", "agricultural"],
  "Social Sciences & Humanities": ["psychology", "education", "social", "humanities", "philosophy", "history", "language", "english", "counsell"],
  "Law & Legal Studies": ["law", "legal", "jurisprudence"],
  "Art & Design": ["art", "design", "animation", "multimedia", "visual effect", "creative", "advertising", "cinematic", "cinematography", "3d model", "immersive media", "music", "film"],
  "Communication & Media": ["communication", "media", "journalism", "public relation", "strategic comm"],
};

function categoryKey(title: string): string {
  const lc = title?.toLowerCase() || "";
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(kw => lc.includes(kw))) return cat;
  }
  return "Other Programs";
}


const Countdown = () => {
  const [timeLeft, setTimeLeft] = useState({ days: 29, hours: 19, minutes: 0, seconds: 4 });

  useEffect(() => {
    // Generate a fixed target date every time the component mounts, so it always ticks down from ~29 days
    const targetDate = new Date().getTime() + (29 * 24 * 60 * 60 * 1000) + (19 * 60 * 60 * 1000) + (4 * 1000);
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      if (distance < 0) return;
      setTimeLeft({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000)
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const TimeUnit = ({ value, label }: { value: number, label: string }) => (
    <div className="flex flex-col items-center justify-center w-20 h-24 md:w-32 md:h-36 bg-white border border-gray-300 rounded-2xl shadow-sm">
      <span className="text-4xl md:text-[56px] font-extrabold text-[#475569] leading-none mb-1 md:mb-2">{value}</span>
      <span className="text-[13px] md:text-base font-semibold text-gray-500">{label}</span>
    </div>
  );

  return (
    <div className="flex items-center justify-center gap-1.5 md:gap-4 my-8 md:my-10">
      <TimeUnit value={timeLeft.days} label="Days" />
      <span className="text-2xl md:text-4xl font-extrabold text-[#475569] mb-8">:</span>
      <TimeUnit value={timeLeft.hours} label="Hours" />
      <span className="text-2xl md:text-4xl font-extrabold text-[#475569] mb-8">:</span>
      <TimeUnit value={timeLeft.minutes} label="Minutes" />
      <span className="text-2xl md:text-4xl font-extrabold text-[#475569] mb-8">:</span>
      <TimeUnit value={timeLeft.seconds} label="Seconds" />
    </div>
  );
};

const parseJsonArray = (val: any): string[] => {
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

const amenityIcons: Record<string, React.ElementType> = {
  wifi: Wifi, gym: Dumbbell, security: ShieldCheck, parking: Car,
};

function getAmenityIcon(amenity: string) {
  const key = amenity.toLowerCase();
  for (const [k, Icon] of Object.entries(amenityIcons)) {
    if (key.includes(k)) return Icon;
  }
  return null;
}

const fallbackImages = [
  "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80",
  "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80",
  "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&q=80",
  "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80",
  "https://images.unsplash.com/photo-1536376072261-38c75010e6c9?w=800&q=80",
  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80",
  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80",
  "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80",
  "https://images.unsplash.com/photo-1502672023488-70e25813eb80?w=800&q=80",
  "https://images.unsplash.com/photo-1558036117-15d82a90b9b1?w=800&q=80",
  "https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&q=80",
  "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80",
  "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?w=800&q=80",
  "https://images.unsplash.com/photo-1460317442991-0ec209397118?w=800&q=80",
  "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&q=80",
  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80"
];

export default function UniversityDetail() {

  const { universityId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { formatCurrency } = useCurrency();
  const { data: liveU = [], isLoading } = useTableData("universities");
  const { data: liveC = [] } = useTableData("courses", { select: COURSE_LIST_SELECT });
  const { data: liveA = [] } = useTableData("accommodations");
  const { data: deptData = [] } = useTableData("departments", { orderBy: "name" });
  const { addCourse, removeCourse, isComparing, compareList } = useCourseCompare();

  const baseUnis = liveU.length > 0 ? liveU : (mockU as any[]);
  const unis = useMemo(() => mergePriorityUniversities(baseUnis), [baseUnis]);
  const courses = liveC.length > 0 ? liveC : (mockC as any[]);
  const accoms = liveA.length > 0 ? liveA : (mockA as any[]);

  const uni = useMemo(() => {
    if (!universityId) return undefined;
    const targetSlug = universityId.toLowerCase();

    // 1. Direct slug or id or shortName match in merged unis
    const direct = unis.find((u: any) => 
      generateSlug(u.name) === targetSlug || 
      String(u.id) === String(universityId) ||
      (u.shortName && generateSlug(u.shortName) === targetSlug)
    );
    if (direct) return direct;

    // 2. Fallback matching against ALL_PRIORITY_UNIVERSITIES
    const priorityMatch = ALL_PRIORITY_UNIVERSITIES.find((p) => 
      generateSlug(p.name) === targetSlug ||
      generateSlug(p.shortName) === targetSlug ||
      p.matchKeys.some((k) => {
        const slugKey = generateSlug(k);
        return slugKey === targetSlug || targetSlug.includes(slugKey);
      })
    );

    if (priorityMatch) {
      const existing = unis.find((u: any) => 
        priorityMatch.matchKeys.some((k) => (u.name || "").toLowerCase().includes(k))
      );
      if (existing) return existing;

      return {
        id: priorityMatch.id,
        name: priorityMatch.name,
        city: priorityMatch.city,
        description: priorityMatch.description,
        about_text: priorityMatch.description,
        logo_url: priorityMatch.logo_url,
        hero_image: priorityMatch.hero_image,
        faqs: [],
        registration_steps: [],
      };
    }

    return undefined;
  }, [unis, universityId]);

  const uniCourses = courses.filter((c: any) => String(c.university_id) === String(uni?.id));
  const similarUnis = uni ? unis.filter((u: any) => u.id !== uni.id && u.name !== uni.name).slice(0, 3) : [];

  const [tab, setTab] = useState<TabKey>("overview");
  // removed leadOpen and leadCtx
  const [cSearch, setCSearch] = useState("");
  const [cLevel, setCLevel] = useState("all");
  const [cCategory, setCCategory] = useState("all");
  const [tempSearch, setTempSearch] = useState("");
  const [tempLevel, setTempLevel] = useState("all");
  const [tempCategory, setTempCategory] = useState("all");
  const [cPage, setCPage] = useState(1);
  const itemsPerPage = 8;
  const [isScrolled, setIsScrolled] = useState(false);
  const [selected, setSelected] = useState<any | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);

  useEffect(() => {
    if (selected) {
      setActiveImage(selected.image_url);
    } else {
      setActiveImage(null);
    }
  }, [selected]);

  const parseJsonArray = (val: any): string[] => {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
      try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
    }
    return [];
  };

  const fallbackImages = [
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&q=80",
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80",
    "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800&q=80",
    "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80"
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 350);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const nearbyAccom = useMemo(() => {
    if (!uni) return [];
    return accoms.filter((a: any) => {
      const ids = parseJsonArray(a.near_university_ids);
      return ids.map(String).includes(String(uni.id));
    });
  }, [uni, accoms]);

  // Group courses by field category for Overview table
  const groupedCourses = useMemo(() => {
    const map: Record<string, any[]> = {};
    uniCourses.forEach((c: any) => {
      const k = categoryKey(c.title);
      if (!map[k]) map[k] = [];
      map[k].push(c);
    });
    return CATEGORY_ORDER.filter(k => map[k]?.length).map(k => ({ category: k, courses: map[k] }));
  }, [uniCourses]);

  // Filtered courses for Courses tab
  const filtered = uniCourses.filter((c: any) => {
    const s = cSearch.toLowerCase();
    const matchesSearch = !cSearch || c.title.toLowerCase().includes(s);
    const titleLower = c.title?.toLowerCase() || "";
    let effLevel = c.degree_level || "";
    if (titleLower.includes("advanced diploma")) effLevel = "Advanced Diploma";
    else if (titleLower.includes("diploma")) effLevel = "Diploma";
    else if (titleLower.includes("certificate")) effLevel = "Certificate";
    else if (titleLower.includes("foundation")) effLevel = "Foundation";

    const matchesLevel = cLevel === "all" || 
      effLevel.toLowerCase().includes(cLevel) || 
      levelKey(effLevel).toLowerCase() === cLevel;
    // Aligning category filter with the Overview table's logic
    const matchesCategory = cCategory === "all" || matchesCourseDepartment(c, cCategory) || categoryKey(c.title).toLowerCase() === cCategory.toLowerCase();
    return matchesSearch && matchesLevel && matchesCategory;
  });

  const paged = filtered.slice((cPage - 1) * itemsPerPage, cPage * itemsPerPage);
  const totalP = Math.ceil(filtered.length / itemsPerPage);

  // Include all departments from DB (or STUDY_AREAS fallback) plus any categories present on courses
  const categories = useMemo(() => {
    const hasDbDepts = Array.isArray(deptData) && deptData.length > 0;
    const set = new Set<string>(hasDbDepts ? [] : STUDY_AREAS);
    if (deptData && Array.isArray(deptData)) {
      deptData.forEach((d: any) => {
        if (d.name && typeof d.name === "string" && d.name.trim()) {
          set.add(d.name.trim());
        }
      });
    }
    if (courses && Array.isArray(courses)) {
      courses.forEach((c: any) => {
        if (c.category && typeof c.category === "string" && c.category.trim()) {
          set.add(c.category.trim());
        }
      });
    }
    return Array.from(set).sort();
  }, [deptData, courses]);
  const levels = useMemo(() => {
    return [...new Set(uniCourses.map((c: any) => {
      const titleLower = c.title?.toLowerCase() || "";
      let effLevel = c.degree_level || "";
      if (titleLower.includes("advanced diploma")) effLevel = "Advanced Diploma";
      else if (titleLower.includes("diploma")) effLevel = "Diploma";
      else if (titleLower.includes("certificate")) effLevel = "Certificate";
      else if (titleLower.includes("foundation")) effLevel = "Foundation";
      return levelKey(effLevel);
    }))];
  }, [uniCourses]);
if (isLoading) return <div className="min-h-screen flex flex-col bg-white"><MegaMenu /><LoadingScreen label="Loading university" className="flex-1" /><PublicFooter /></div>;
  if (!uni) return <div className="min-h-screen flex flex-col bg-background"><MegaMenu /><div className="flex-1 flex items-center justify-center"><div className="text-center space-y-4"><Building className="h-16 w-16 text-muted-foreground mx-auto" /><h1 className="text-2xl font-bold">University Not Found</h1><Link to="/universities"><Button>Browse All</Button></Link></div></div><PublicFooter /></div>;

  // removed open function
  const about = uni.about_text || uni.aboutText || uni.description || "";
  const faqs: any[] = Array.isArray(uni.faqs) ? uni.faqs : [];
  const steps: string[] = Array.isArray(uni.registration_steps || uni.registrationSteps) ? (uni.registration_steps || uni.registrationSteps) : [];
  const isPaid = PAID_UNIS.includes(uni.name);
  const logo = uni.logo_url || LOGOS[uni.name] || "/placeholder-university-logo.png";
  const stepIcons = [FileText, CheckCircle, HomeIcon, Car, MapPinCheck];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <MegaMenu disableSticky />

      {/* ═══ HERO: Big Logo + Name + Buttons ═══ */}
      <section className="pb-10 pt-4 md:pt-0 bg-white">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="relative overflow-hidden bg-[#EEF4FF] p-5 md:py-16 md:px-10 rounded-2xl md:rounded-tl-md md:rounded-tr-[3rem] md:rounded-bl-[3rem] md:rounded-br-md min-h-[160px] md:min-h-[220px]">
            {/* Background Hero Banner Image (if available) */}
            {(uni.hero_image || CAMPUS_IMAGES[uni.name]) && (
              <div className="absolute inset-0 z-0 pointer-events-none">
                <img
                  src={uni.hero_image || CAMPUS_IMAGES[uni.name]}
                  alt={`${uni.name} Campus Hero`}
                  className="w-full h-full object-cover opacity-25"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#EEF4FF] via-[#EEF4FF]/95 to-[#EEF4FF]/80" />
              </div>
            )}

            <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-8 w-full">
              {/* Desktop Logo */}
              <img src={logo} alt={uni.name} className="hidden md:block h-40 w-40 object-contain rounded-xl bg-white p-4 shadow shrink-0" />
              
              <div className="flex-1 flex flex-col w-full">
                {/* Mobile Header Block (Logo + Name + Location) */}
                <div className="flex flex-row items-start gap-4 mb-5 md:hidden">
                  <img src={logo} alt={uni.name} className="h-[84px] w-[84px] object-contain rounded-xl bg-white p-2 shadow-sm shrink-0" />
                  <div className="flex flex-col pt-1">
                    <h1 className="text-[20px] font-semibold text-[#1E293B] leading-tight">{uni.name}</h1>
                    {uni.city && (
                      <p className="flex text-black items-center justify-start gap-1.5 text-[13px] mt-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#2F4F97]" />
                        {uni.city}, Malaysia
                      </p>
                    )}
                  </div>
                </div>

                {/* Desktop Header Text */}
                <h1 className="hidden md:block text-4xl font-semibold text-[#1E293B] mb-4 text-left">{uni.name}</h1>
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  {/* Desktop Location */}
                  {uni.city && (
                    <p className="hidden md:flex text-black items-center justify-start gap-2 text-lg">
                      <MapPin className="h-5 w-5 text-[#2F4F97]" />
                      {uni.city}, Malaysia
                    </p>
                  )}
                  
                  {/* Mobile Buttons */}
                  <div className="flex md:hidden flex-row gap-3 w-full justify-center">
                    <Button className="rounded-[20px] font-semibold h-[52px] flex-1 text-[14px]" onClick={() => navigate(`/apply?universityId=${uni.id}`)}>
                      Apply Now
                    </Button>
                    <Button variant="outline" className="hover:text-white hover:bg-[#2F4F97] hover:border-[#2F4F97] rounded-[20px] font-semibold h-[52px] flex-1 text-[14px]" onClick={() => navigate("/contact")}>
                      Ask Us
                    </Button>
                  </div>

                  {/* Desktop Buttons */}
                  <div className="hidden md:flex flex-row gap-3 w-auto justify-end">
                    <Button className="rounded-[20px] font-semibold px-10 h-14 text-[15px]" onClick={() => navigate(`/apply?universityId=${uni.id}`)}>
                      Apply Now
                    </Button>
                    <Button variant="outline" className="hover:text-white hover:bg-[#2F4F97] hover:border-[#2F4F97] rounded-[20px] font-semibold px-10 h-14 text-[15px]" onClick={() => navigate("/contact")}>
                      Ask Us
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ STICKY TAB NAV (replaces navbar when scrolled) ═══ */}
      <nav className="sticky top-0 z-40 shadow-sm transition-all duration-300 bg-white">
        <div className="w-full max-w-[1000px] mx-auto px-4 flex items-center justify-between min-h-[60px] md:min-h-[80px] py-2">
          {/* Left: Logo + Tabs */}
          <div className="flex items-center gap-3 md:gap-6 min-w-0 overflow-hidden flex-1">
            <div className={`flex items-center transition-all duration-300 ${isScrolled ? 'opacity-100 translate-x-0 w-auto mr-1 md:mr-4' : 'opacity-0 -translate-x-4 w-0 overflow-hidden m-0'}`}>
              <img src={logo} alt={uni.name} className="h-10 w-12 md:h-20 md:w-28 object-contain shrink-0" />
            </div>
            <div className="flex items-center gap-1 md:gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden w-full">
              {(["overview", "courses", "accommodation"] as TabKey[]).map(k => (
                <button key={k} onClick={() => { setTab(k); setCPage(1); }}
                  className={`capitalize whitespace-nowrap shrink-0 text-[13px] md:text-base font-medium md:font-normal px-2 md:px-4 py-1.5 md:py-2 rounded-xl transition-colors ${k === "accommodation" ? (isScrolled ? "hidden md:block" : "block") : "block"} ${tab === k ? "text-[#2F4F97] bg-[#2F4F97]/10" : "text-gray-500 hover:text-[#1E293B] hover:bg-gray-100"}`}
                >{k}</button>
              ))}
            </div>
          </div>
          {/* Right: CTA Buttons */}
          <div className={`flex items-center transition-all duration-300 shrink-0 ${isScrolled ? 'gap-2 pl-3 opacity-100 translate-x-0 w-auto' : 'opacity-0 translate-x-4 pointer-events-none w-0 overflow-hidden m-0 p-0'}`}>
            {/* Mobile Buttons */}
            <div className="flex md:hidden items-center gap-2">
              <Button className="rounded-[20px] font-semibold px-5 h-10 text-[14px]" onClick={() => navigate(`/apply?universityId=${uni.id}`)}>
                Apply
              </Button>
              <Button variant="outline" className="hover:text-white hover:bg-[#2F4F97] hover:border-[#2F4F97] rounded-[20px] font-semibold h-10 w-12 p-0 flex items-center justify-center shrink-0" onClick={() => navigate("/contact")}>
                <span className="font-bold text-[16px]">?</span>
              </Button>
            </div>
            
            {/* Desktop Buttons */}
            <div className="hidden md:flex items-center gap-2">
              <Button className="rounded-[20px] font-semibold px-6 h-10 text-[14px]" onClick={() => navigate(`/apply?universityId=${uni.id}`)}>
                Apply Now
              </Button>
              <Button variant="outline" className="hover:text-white hover:bg-[#2F4F97] hover:border-[#2F4F97] rounded-[20px] font-semibold px-6 h-10 text-[14px]" onClick={() => navigate("/contact")}>
                Ask Us
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* ══════════ OVERVIEW TAB ══════════ */}
      {tab === "overview" && (
        <>
          {/* About */}
          <section className="py-12 bg-white">
            <div className="w-full max-w-[1000px] mx-auto px-4">
              <h2 className="text-xl md:text-2xl font-semibold text-[#1E293B] mb-8">About {uni.name}</h2>
              
              {uni.about_text?.trim().startsWith('<') ? (
                <div 
                  className="prose max-w-none text-black text-[12px] md:text-[14px]"
                  dangerouslySetInnerHTML={{ __html: uni.about_text }} 
                />
              ) : (
                <div className="text-black leading-relaxed text-justify space-y-8">
                  {/* Paragraph 1 */}
                  <p className="text-black text-[12px] md:text-[14px]">
                    {(() => {
                      const firstPara = about ? about.split('\n').filter((p: string) => p.trim() !== '')[0] || "" : "";
                      const fallback = `As one of the premier educational institutions, ${uni.name} adheres to the strictest requirements for high-quality degrees. A study conducted by leading industry analysts found that ${uni.name} is one of the top universities where major corporations prefer graduate employment, which proves the quality of our academicians, courses, student development plans, and our stellar reputation in the industry. The institution is dedicated to producing industry-ready graduates who are equipped to tackle global challenges with innovative solutions.`;
                      return firstPara.length > 400 ? firstPara : (firstPara ? `${firstPara} ${fallback}` : fallback);
                    })()}
                  </p>

                  {/* High-Res Campus Image */}
                  <div className="rounded-xl rounded-bl-[8rem] md:rounded-bl-[11rem] overflow-hidden border border-gray-100 bg-gray-50 flex justify-center">
                    <img 
                      src={
                        uni.hero_image ||
                        CAMPUS_IMAGES[uni.name] || 
                        `https://en.your-uni.com/assets/images/university/${uni.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}.webp`
                      }
                      alt={`Campus of ${uni.name}`} 
                      className="w-full h-auto object-contain"
                      onError={(e) => {
                        // Fallback to a high-res generic campus image if the specific uni image isn't found on the server
                        (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1200&q=80";
                      }}
                    />
                  </div>

                  {/* Paragraph 2 */}
                  <p className="text-black text-[12px] md:text-[14px]">
                    {(() => {
                      const secondPara = about ? about.split('\n').filter((p: string) => p.trim() !== '').slice(1).join('\n\n') || "" : "";
                      const fallback = `From the moment of conceptualization, ${uni.name} has been committed to fostering a diverse, inclusive, and vibrant campus life that encourages cross-cultural exchange and personal growth. The university recognizes the accelerated development of the globalization of education and has regarded global partnerships as an internationally visible entity. The university's state-of-the-art facilities, modern research laboratories, and expansive libraries provide an ideal ecosystem for collaboration and discovery. By continuously adapting its curriculum to meet the rapidly evolving demands of the global market, ${uni.name} empowers its students to become visionary leaders and pioneers in their respective fields. Students benefit from a truly transformative university journey.`;
                      return secondPara.length > 400 ? secondPara : (secondPara ? `${secondPara} ${fallback}` : fallback);
                    })()}
                  </p>
                </div>
              )}
            </div>
          </section>



          {/* Courses & Fees by Category (MOST IMPORTANT) */}
          {groupedCourses.length > 0 && (
            <section className="bg-white py-10">
              <div className="w-full max-w-[1000px] mx-auto px-4">
                <h2 className="text-xl md:text-2xl font-semibold text-[#1E293B] mb-6">
                  Courses and Fees for International Students
                </h2>
                <Accordion type="multiple" defaultValue={[groupedCourses[0]?.category]} className="space-y-0">
                  {groupedCourses.map(({ category, courses: gc }) => (
                    <AccordionItem key={category} value={category} className="border-b border-gray-200 bg-transparent last:border-b-0">
                      <AccordionTrigger className="px-0 py-4 hover:no-underline text-black">
                        <span className="text-[12px] md:text-[14px] font-medium">
                          {category}
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="p-0 pb-6">
                        <div className="border border-gray-400 rounded-lg overflow-hidden bg-white">
                          <div className="overflow-x-auto">
                            <table className="w-full text-[12px] md:text-[14px]">
                              <thead>
                                <tr className="bg-[#EEF4FF] text-left border-b border-gray-400">
                                  <th className="px-3 md:px-6 py-3 md:py-4 font-medium text-gray-800 w-[60%] md:w-auto">Program</th>
                                  <th className="px-3 md:px-6 py-3 md:py-4 font-medium text-gray-800 whitespace-normal md:whitespace-nowrap leading-tight w-[20%] md:w-auto">Tuition Fees per Year</th>
                                  <th className="px-3 md:px-6 py-3 md:py-4 font-medium text-gray-800 w-[20%] md:w-auto">Duration</th>
                                </tr>
                              </thead>
                              <tbody>
                                {gc.map((c: any, i: number) => {
                                  const fee = getCourseTuitionFee(c);
                                  return (
                                    <tr key={c.id} className="border-b border-gray-200 last:border-0 hover:bg-gray-50/50 transition-colors">
                                      <td className="px-3 md:px-6 py-3 md:py-4">
                                        <Link to={`/courses/${generateSlug(c.title)}`} className="text-black hover:text-[#2F4F97] transition-colors">
                                          {c.title}
                                        </Link>
                                      </td>
                                      <td className="px-3 md:px-6 py-3 md:py-4 text-black whitespace-normal md:whitespace-nowrap leading-tight">
                                        {fee ? formatCurrency(fee) : "-"}
                                      </td>
                                      <td className="px-3 md:px-6 py-3 md:py-4 text-black whitespace-nowrap">{c.duration}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </section>
          )}

          {/* Offer Letter / Intake / Location row */}
          {/* Offer Letter / Intake / Location row */}
          <section className="bg-white py-8 md:py-16">
            <div className="w-full max-w-[1000px] mx-auto px-2 md:px-4 grid grid-cols-3 gap-2 md:gap-8">
              
              {/* Item 1: Offer Letter */}
              <div className="flex flex-col items-center text-center">
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 md:w-44 md:h-44 flex items-center justify-center mb-3 md:mb-6 mt-4 md:mt-0">
                  <div className="absolute inset-0 bg-[#EEF4FF] transition-transform duration-700 hover:scale-105" style={{ borderRadius: '73% 27% 41% 59% / 43% 44% 56% 57%' }}></div>
                  <div className="absolute -top-1 -left-2 md:-top-2 md:-left-4 w-6 h-6 md:w-10 md:h-10 bg-[#EEF4FF] opacity-90" style={{ borderRadius: '40% 60% 70% 30% / 40% 50% 60% 50%' }}></div>
                  <div className="absolute -bottom-1 -right-1 md:-bottom-1 md:-right-2 w-4 h-4 md:w-6 md:h-6 bg-[#EEF4FF] opacity-90" style={{ borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%' }}></div>
                  <FileText className="relative z-10 w-8 h-8 sm:w-10 sm:h-10 md:w-20 md:h-20 text-[#2F4F97]" />
                </div>
                <h4 className="font-semibold text-[#1E293B] text-[12px] sm:text-base md:text-2xl mb-1 md:mb-2 leading-tight">Offer Letter</h4>
                <p className="text-gray-500 text-[10px] sm:text-xs md:text-base leading-tight">{isPaid ? "Fees Apply" : "Free"}</p>
              </div>

              {/* Item 2: Intake */}
              <div className="flex flex-col items-center text-center">
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 md:w-44 md:h-44 flex items-center justify-center mb-3 md:mb-6 mt-4 md:mt-0">
                  <div className="absolute inset-0 bg-[#EEF4FF] transition-transform duration-700 hover:scale-105" style={{ borderRadius: '43% 57% 55% 45% / 54% 28% 72% 46%' }}></div>
                  <div className="absolute -top-2 -right-1 md:-top-4 md:-right-1 w-7 h-7 md:w-12 md:h-12 bg-[#EEF4FF] opacity-90" style={{ borderRadius: '50% 50% 30% 70% / 50% 60% 40% 50%' }}></div>
                  <div className="absolute top-1/2 -left-2 md:-left-5 w-5 h-5 md:w-8 md:h-8 bg-[#EEF4FF] opacity-90" style={{ borderRadius: '73% 27% 41% 59% / 43% 44% 56% 57%' }}></div>
                  <CalendarDays className="relative z-10 w-8 h-8 sm:w-10 sm:h-10 md:w-20 md:h-20 text-[#2F4F97]" />
                </div>
                <h4 className="font-semibold text-[#1E293B] text-[12px] sm:text-base md:text-2xl mb-1 md:mb-2 leading-tight">Intake</h4>
                <p className="text-gray-500 text-[10px] sm:text-xs md:text-base leading-tight">
                  {(() => {
                    const intakes = new Set<string>();
                    uniCourses.forEach((c: any) => {
                      if (c.intake_months && Array.isArray(c.intake_months)) {
                        c.intake_months.forEach((m: string) => intakes.add(m.substring(0, 3)));
                      }
                    });
                    const intakeArr = Array.from(intakes);
                    return intakeArr.sort(() => 0.5 - Math.random()).slice(0, 3).join(', ') || "Mar, Jul, Oct";
                  })()}
                </p>
              </div>

              {/* Item 3: Location */}
              <div className="flex flex-col items-center text-center">
                <div className="relative w-20 h-20 sm:w-28 sm:h-28 md:w-44 md:h-44 flex items-center justify-center mb-3 md:mb-6 mt-4 md:mt-0">
                  <div className="absolute inset-0 bg-[#EEF4FF] transition-transform duration-700 hover:scale-105" style={{ borderRadius: '52% 48% 69% 31% / 43% 66% 34% 57%' }}></div>
                  <div className="absolute top-2 -right-2 md:top-6 md:-right-6 w-6 h-6 md:w-10 md:h-10 bg-[#EEF4FF] opacity-90" style={{ borderRadius: '40% 60% 70% 30% / 40% 50% 60% 50%' }}></div>
                  <MapPin className="relative z-10 w-8 h-8 sm:w-10 sm:h-10 md:w-20 md:h-20 text-[#2F4F97]" />
                </div>
                <h4 className="font-semibold text-[#1E293B] text-[12px] sm:text-base md:text-2xl mb-1 md:mb-2 leading-tight">Location</h4>
                <p className="text-gray-500 text-[10px] sm:text-xs md:text-base leading-tight">{uni.city || "Malaysia"}, MY</p>
              </div>

            </div>
          </section>

          {/* FAQ */}
          {faqs.length > 0 && (
            <section className="bg-white py-10">
              <div className="w-full max-w-[1000px] mx-auto px-4">
                <h2 className="text-xl md:text-2xl font-semibold text-[#1E293B] mb-6 flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-[#2F4F97]" />Frequently Asked Questions About {uni.name}
                </h2>
                <Accordion type="single" collapsible className="space-y-2">
                  {faqs.map((f: any, i: number) => (
                    <AccordionItem key={i} value={`f${i}`} className="border rounded-xl px-4 bg-gray-50">
                      <AccordionTrigger className="text-[12px] md:text-[14px] font-semibold hover:no-underline text-left">{f.question}</AccordionTrigger>
                      <AccordionContent className="text-black text-[12px] md:text-[14px] leading-relaxed">{f.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </div>
            </section>
          )}
          {/* Registration Steps */}
          <section className="bg-white py-12">
            <div className="w-full max-w-[1000px] mx-auto px-4">
              <h2 className="text-xl md:text-2xl font-semibold text-[#1E293B] text-center mb-10">
                Registration steps at {uni.name}
              </h2>
              <div className="grid grid-cols-6 md:grid-cols-5 gap-x-4 gap-y-10 md:gap-4 text-center">
                
                {/* Step 1 */}
                <div className="flex flex-col items-center col-span-2 md:col-span-1">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-white border-2 border-[#1E293B] rounded flex items-center justify-center font-bold text-[#1E293B] text-xs md:text-sm mb-2 md:mb-4 relative" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    1
                  </div>
                  <h4 className="font-semibold text-[#1E293B] text-[11px] md:text-[15px] mb-2 md:mb-4 h-8 md:h-10 flex items-center justify-center leading-tight">Eligibility<br className="hidden md:block"/> Letter</h4>
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-white border-2 border-[#1E293B] rounded-xl flex items-center justify-center mt-auto" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    <FileText className="w-6 h-6 md:w-10 md:h-10 text-[#2F4F97]" />
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex flex-col items-center col-span-2 md:col-span-1">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-white border-2 border-[#1E293B] rounded flex items-center justify-center font-bold text-[#1E293B] text-xs md:text-sm mb-2 md:mb-4 relative" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    2
                  </div>
                  <h4 className="font-semibold text-[#1E293B] text-[11px] md:text-[15px] mb-2 md:mb-4 h-8 md:h-10 flex items-center justify-center leading-tight">Student Visa<br/>Process</h4>
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-white border-2 border-[#1E293B] rounded-xl flex items-center justify-center mt-auto" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    <CheckCircle className="w-6 h-6 md:w-10 md:h-10 text-[#2F4F97]" />
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex flex-col items-center col-span-2 md:col-span-1">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-white border-2 border-[#1E293B] rounded flex items-center justify-center font-bold text-[#1E293B] text-xs md:text-sm mb-2 md:mb-4 relative" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    3
                  </div>
                  <h4 className="font-semibold text-[#1E293B] text-[11px] md:text-[15px] mb-2 md:mb-4 h-8 md:h-10 flex items-center justify-center leading-tight">Accommodation</h4>
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-white border-2 border-[#1E293B] rounded-xl flex items-center justify-center mt-auto" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    <BedDouble className="w-6 h-6 md:w-10 md:h-10 text-[#2F4F97]" />
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex flex-col items-center col-span-2 col-start-2 md:col-span-1 md:col-start-auto">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-white border-2 border-[#1E293B] rounded flex items-center justify-center font-bold text-[#1E293B] text-xs md:text-sm mb-2 md:mb-4 relative" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    4
                  </div>
                  <h4 className="font-semibold text-[#1E293B] text-[11px] md:text-[15px] mb-2 md:mb-4 h-8 md:h-10 flex items-center justify-center leading-tight">Airport Pickup</h4>
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-white border-2 border-[#1E293B] rounded-xl flex items-center justify-center mt-auto" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    <Car className="w-6 h-6 md:w-10 md:h-10 text-[#2F4F97]" />
                  </div>
                </div>

                {/* Step 5 */}
                <div className="flex flex-col items-center col-span-2 md:col-span-1">
                  <div className="w-6 h-6 md:w-8 md:h-8 bg-white border-2 border-[#1E293B] rounded flex items-center justify-center font-bold text-[#1E293B] text-xs md:text-sm mb-2 md:mb-4 relative" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    5
                  </div>
                  <h4 className="font-semibold text-[#1E293B] text-[11px] md:text-[15px] mb-2 md:mb-4 h-8 md:h-10 flex items-center justify-center leading-tight">Arrival</h4>
                  <div className="w-12 h-12 md:w-20 md:h-20 bg-white border-2 border-[#1E293B] rounded-xl flex items-center justify-center mt-auto" style={{ boxShadow: '3px 3px 0px 0px #2F4F97' }}>
                    <MapPinCheck className="w-6 h-6 md:w-10 md:h-10 text-[#2F4F97]" />
                  </div>
                </div>

              </div>
            </div>
          </section>

          {/* Similar Universities */}
          {similarUnis.length > 0 && (
            <section className="py-10">
              <div className="w-full max-w-[1000px] mx-auto px-4">
                <h2 className="text-xl font-semibold text-[#1E293B] mb-6">Similar to {uni.name}</h2>
                <div className="flex overflow-x-auto gap-4 pb-4 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 sm:pb-0 snap-x snap-mandatory sm:snap-none">
                  {similarUnis.map((su: any) => (
                    <Link key={su.id} to={`/universities/${generateSlug(su.name)}`} className="h-full w-[300px] sm:w-auto shrink-0 sm:shrink snap-center">
                      <Card className="h-full border-[#e8e8e8] group hover:border-[#2F4F97] transition-colors overflow-hidden" style={{ borderRadius: "16px" }}>
                        <CardContent className="p-0 flex flex-col h-full">
                          <div className="h-48 flex items-center justify-center bg-gray-50/50 border-b p-6 shrink-0">
                            <img 
                              src={LOGOS[su.name] || su.logo_url} 
                              alt={su.name} 
                              className="max-h-32 max-w-[200px] object-contain" 
                            />
                          </div>
                          <div className="p-5 flex-1 flex flex-col">
                            <h3 className="font-bold text-base text-[#1E293B] mb-2 line-clamp-2 leading-snug h-12">{su.name}</h3>
                            
                            <div className="space-y-2 mb-4">
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <MapPin className="h-3.5 w-3.5 text-[#2F4F97]" />
                                <span>{su.city || "Malaysia"}</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs text-gray-500">
                                <BookOpen className="h-3.5 w-3.5 text-[#64748B]" />
                                <span>{courses.filter((c: any) => String(c.university_id) === String(su.id)).length} Courses Available</span>
                              </div>
                            </div>

                            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-auto">
                              {su.description}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ══════════ COURSES TAB ══════════ */}
      {tab === "courses" && (
        <section className="py-8">
          <div className="w-full max-w-[1000px] mx-auto px-4">
            {/* Filter Bar */}
            <div className="mb-8">
              <div className="rounded-xl border border-gray-900 bg-white overflow-hidden shadow-sm">
                <div className="bg-[#EEF4FF] border-b border-gray-900 px-6 py-4">
                  <h3 className="text-[20px] font-bold text-gray-900">Filter courses</h3>
                </div>
                <div className="p-6 flex flex-col gap-4">
                  {/* Filter Inputs Row */}
                  <div className="flex flex-col md:flex-row gap-4 w-full">
                    <div className="w-full md:flex-1">
                      <Select value={tempCategory} onValueChange={setTempCategory}>
                        <SelectTrigger className="w-full bg-white border border-gray-300 h-11 rounded-lg text-gray-500"><SelectValue placeholder="All Category" /></SelectTrigger>
                        <SelectContent className="max-h-72">
                          <SelectItem value="all">All Category</SelectItem>
                          {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="w-full md:flex-1">
                      <Select value={tempLevel} onValueChange={setTempLevel}>
                        <SelectTrigger className="w-full bg-white border border-gray-300 h-11 rounded-lg text-gray-500"><SelectValue placeholder="All Qualification" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Qualification</SelectItem>
                          {levels.map(l => <SelectItem key={l} value={l.toLowerCase()}>{l}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="w-full md:flex-[1.5] relative group/search">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 group-focus-within/search:!text-white transition-colors pointer-events-none" />
                      <Input 
                        placeholder="Search by Program Title" 
                        value={tempSearch} 
                        onChange={e => setTempSearch(e.target.value)} 
                        className="pr-9 bg-white border border-gray-300 h-11 rounded-lg text-gray-700 focus:!text-white focus:placeholder:!text-white/70" 
                      />
                    </div>
                  </div>
                  
                  {/* Actions Row */}
                  <div className="flex gap-2 justify-end w-full pt-2">
                    <Button 
                      className="w-full md:w-auto h-11 px-8 rounded-[20px] font-bold"
                      onClick={() => { setCSearch(tempSearch); setCLevel(tempLevel); setCCategory(tempCategory); setCPage(1); }}
                    >
                      Apply
                    </Button>
                    <Button 
                      variant="outline"
                      className="w-full md:w-auto h-11 px-8 rounded-[20px] font-bold"
                      onClick={() => { setTempSearch(""); setTempLevel("all"); setTempCategory("all"); setCSearch(""); setCLevel("all"); setCCategory("all"); setCPage(1); }}
                    >
                      Reset
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-500 mb-4"><span className="font-bold text-[#1E293B]">{filtered.length}</span> courses found</p>
            <div className="flex flex-col divide-y divide-gray-200 border-t border-gray-200 mt-4">
              {paged.map((c: any, idx: number) => (
                <div key={`${c.id || idx}-${cLevel}-${cCategory}`} className="bg-white py-8">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                      {/* Left: Info Section */}
                      <div className="flex-1 space-y-4">
                        <Link to={`/courses/${generateSlug(c.title)}`} className="text-[18px] font-medium text-[#1E293B] hover:text-[#2F4F97] transition-colors block">
                          {c.title}
                        </Link>
                        
                        <div className="flex flex-col space-y-2">
                          <div className="flex items-center gap-2 text-[14px] text-gray-600 font-normal">
                            <Building className="h-4 w-4 text-gray-500" />
                            {uni.name}
                          </div>
                          
                          <div className="flex items-center gap-2 text-[14px] text-gray-600 font-normal flex-wrap">
                            <span className="flex items-center justify-center w-4 h-4 bg-gray-500 text-white rounded-full text-[10px] font-bold shrink-0 italic font-serif">i</span>
                            <span>
                              {(() => {
                                const fee = getCourseTuitionFee(c);
                                return fee ? `${formatCurrency(fee)}/Year` : "Tuition Fee on Request";
                              })()} • {isPaid ? "Paid Offer" : "Free Offer Letter"} • {c.duration} {c.intake_months?.length > 0 && `• ${c.intake_months.slice(0, 3).join(', ')} Intake`}
                            </span>
                          </div>
                        </div>

                        {/* Compare button for desktop */}
                        <div className="hidden md:block pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className={`h-9 px-4 rounded-lg font-medium transition-colors bg-white border ${
                              isComparing(c.id) 
                                ? "text-[#2F4F97] border-[#2F4F97] bg-[#EEF4FF]" 
                                : "text-gray-600 border-gray-200 hover:text-[#2F4F97] hover:border-[#2F4F97] hover:bg-gray-50"
                            }`}
                            onClick={(e) => {
                              e.preventDefault();
                              if (isComparing(c.id)) {
                                removeCourse(c.id);
                              } else {
                                if (compareList.length >= 3) {
                                  toast.error("You can only compare up to 3 courses at once.");
                                  return;
                                }
                                addCourse(c);
                                toast.success("Added to comparison");
                              }
                            }}
                          >
                            <Layers className="h-3.5 w-3.5 mr-2" />
                            Compare
                          </Button>
                        </div>
                      </div>

                      {/* Right: Actions Section */}
                      <div className="flex flex-row md:flex-col gap-2 md:gap-3 w-full md:w-40 shrink-0 mt-4 md:mt-0 pt-4 border-t border-gray-100 md:border-none md:pt-0">
                        {/* Mobile Compare Button */}
                        <Button
                          variant="outline"
                          className={`md:hidden h-11 w-11 shrink-0 rounded-[20px] border bg-white ${
                            isComparing(c.id) 
                              ? "border-[#2F4F97] text-[#2F4F97] bg-[#EEF4FF]" 
                              : "border-gray-200 text-gray-500"
                          }`}
                          onClick={(e) => {
                            e.preventDefault();
                            if (isComparing(c.id)) {
                              removeCourse(c.id);
                            } else {
                              if (compareList.length >= 3) {
                                toast.error("You can only compare up to 3 courses at once.");
                                return;
                              }
                              addCourse(c);
                              toast.success("Added to comparison");
                            }
                          }}
                        >
                          <Layers className="h-4 w-4" />
                        </Button>
                        <Button className="flex-1 md:w-full rounded-[20px] font-bold h-11" onClick={e => { e.preventDefault(); navigate(`/apply?courseId=${c.id}`); }}>
                          Apply Now
                        </Button>
                        <Button variant="outline" className="flex-1 md:w-full rounded-[20px] font-bold h-11 hover:text-white hover:bg-[#2F4F97] hover:border-[#2F4F97]" onClick={e => { e.preventDefault(); navigate("/contact"); }}>
                          Ask Us
                        </Button>
                      </div>
                    </div>
                  </div>
              ))}
              {paged.length === 0 && <p className="text-center py-16 text-gray-400">No courses match your filters.</p>}
            </div>
            {totalP > 1 && (
              <div className="flex items-center justify-center gap-1.5 md:gap-2 mt-8 flex-wrap">
                <Button variant="outline" size="sm"  disabled={cPage <= 1} onClick={() => setCPage(cPage - 1)}>Prev</Button>
                {Array.from({ length: totalP }, (_, i) => i + 1)
                  .filter(p => {
                    if (totalP <= 5) return true;
                    if (cPage <= 3) return p <= 5;
                    if (cPage >= totalP - 2) return p >= totalP - 4;
                    return p >= cPage - 2 && p <= cPage + 2;
                  })
                  .map(p => (
                  <Button key={p} variant={p === cPage ? "default" : "outline"} size="sm"
                    className={p === cPage ? "bg-[#2F4F97] text-white hover:bg-[#243E79] border-[#2F4F97]" : "bg-white text-gray-700"} onClick={() => setCPage(p)}>{p}</Button>
                ))}
                <Button variant="outline" size="sm"  disabled={cPage >= totalP} onClick={() => setCPage(cPage + 1)}>Next</Button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ══════════ ACCOMMODATION TAB ══════════ */}
      {tab === "accommodation" && (
        <section className="py-8">
          <div className="w-full max-w-[1000px] mx-auto px-4">
            <p className="text-sm text-gray-500 mb-6">Accommodation options near {uni.name}. For the most current availability and pricing, contact us directly.</p>
            <h3 className="font-bold text-lg text-[#1E293B] mb-4">{nearbyAccom.length} nearby accommodations found</h3>
            {nearbyAccom.length > 0 ? (
              <div className="flex flex-col gap-6">
                {nearbyAccom.map((a: any) => {
                  const amenities = parseJsonArray(a.amenities);
                  const unitTypes = parseJsonArray(a.unit_types || a.room_types);
                  const roomRents = parseJsonArray(a.room_rents);
                  const availableRoomTypes = parseJsonArray(a.available_room_types);

                  return (
                    <Card key={a.id} className="group bg-white rounded-[16px] border-none shadow-none mb-10 overflow-hidden">
                      {/* Top Section (Image + Details) */}
                      <div className="flex flex-col md:flex-row gap-6 items-stretch md:h-[320px]">
                        
                        {/* Left: Image (40%) */}
                        <div className="w-full md:w-[40%] h-[240px] md:h-full shrink-0 relative rounded-l-[16px] overflow-hidden bg-gray-100 group/slider">
                          <div 
                            id={`slider-${a.id}`}
                            className="w-full h-full flex overflow-x-auto snap-x snap-mandatory"
                            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                          >
                            {(() => {
                              const imgs = parseJsonArray(a.image_urls);
                              const images = imgs.length > 0 ? imgs : [a.image_url || fallbackImages[0]];
                              return images.map((img: string, i: number) => (
                                <div key={i} className="w-full h-full shrink-0 snap-center relative">
                                  <img
                                    src={img}
                                    alt={`${a.name} - image ${i + 1}`}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    onError={(e) => {
                                      const target = e.currentTarget as HTMLImageElement;
                                      if (!target.dataset.retried) {
                                        target.dataset.retried = "1";
                                        target.src = fallbackImages[Math.abs(a.name.length) % fallbackImages.length];
                                      }
                                    }}
                                  />
                                </div>
                              ));
                            })()}
                          </div>

                          {parseJsonArray(a.image_urls).length > 1 && (
                            <>
                              <button 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  document.getElementById(`slider-${a.id}`)?.scrollBy({ left: -320, behavior: 'smooth' });
                                }}
                                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#1E293B] flex items-center justify-center opacity-0 group-hover/slider:opacity-100 transition-opacity shadow-sm z-10"
                              >
                                <ChevronLeft className="w-5 h-5" />
                              </button>
                              
                              <button 
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  document.getElementById(`slider-${a.id}`)?.scrollBy({ left: 320, behavior: 'smooth' });
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-[#1E293B] flex items-center justify-center opacity-0 group-hover/slider:opacity-100 transition-opacity shadow-sm z-10"
                              >
                                <ChevronRight className="w-5 h-5" />
                              </button>
                            </>
                          )}
                        </div>

                        {/* Right: Details (60%) */}
                        <div className="w-full md:w-[60%] flex flex-col justify-between py-1">
                          
                          {/* Block 1: Tags, Title, Address */}
                          <div className="pb-3 border-b border-gray-200">
                            {/* Tags */}
                            <div className="flex gap-2 mb-2 mt-2 md:mt-0">
                              {a.tag && <span className="bg-[#2F4F97]/10 text-[#2F4F97] font-normal rounded-sm text-[10px] md:text-xs px-2 py-1 leading-none">{a.tag}</span>}
                              {a.city && <span className="bg-[#2F4F97]/10 text-[#2F4F97] font-normal rounded-sm text-[10px] md:text-xs px-2 py-1 leading-none">{a.city}</span>}
                            </div>

                            <h3 className="text-[16px] md:text-[20px] font-semibold text-[#1E293B] group-hover:text-[#2F4F97] transition-colors leading-tight mb-1 line-clamp-1">
                              {a.name}
                            </h3>

                            {/* Address */}
                            <p className="text-xs md:text-sm font-normal text-[#64748B] flex items-start gap-1 line-clamp-1">
                              {a.address || a.city}, Selangor, Malaysia
                            </p>
                          </div>

                          {/* Block 2: Property Type & Unit Types */}
                          <div className="py-3 border-b border-gray-200">
                            <div className="grid grid-cols-2 gap-0">
                              <div className="flex flex-col gap-1 pr-4">
                                <p className="text-[12px] md:text-sm font-medium text-[#475569]">Property Type</p>
                                <p className="text-[12px] md:text-sm font-normal text-[#64748B] line-clamp-1">{a.property_type || a.type}</p>
                              </div>
                              <div className="flex flex-col gap-1 pr-4">
                                <p className="text-[12px] md:text-sm font-medium text-[#475569]">Unit Types</p>
                                <p className="text-[12px] md:text-sm font-normal text-[#64748B] line-clamp-1">{unitTypes.length > 0 ? unitTypes.join(", ") : "Various"}</p>
                              </div>
                            </div>
                          </div>

                          {/* Block 3: Travel Distance / Time */}
                          <div className="py-3 border-b border-gray-200">
                            <p className="text-[12px] md:text-sm font-medium text-[#475569] mb-2">Travel Distance / Time</p>
                            {(() => {
                              let tdt = a.travel_distance_time;
                              if (typeof tdt === 'string') {
                                try { tdt = JSON.parse(tdt); } catch { tdt = null; }
                              }
                              return tdt && typeof tdt === 'object' && Object.keys(tdt).length > 0 ? (
                                <div className="flex items-center gap-6">
                                  {tdt.walking && (
                                    <span className="flex items-center gap-2 text-[12px] md:text-sm font-normal text-[#64748B]">
                                      <Footprints className="h-4 w-4" /> {tdt.walking}
                                    </span>
                                  )}
                                  {tdt.car && (
                                    <span className="flex items-center gap-2 text-[12px] md:text-sm font-normal text-[#64748B]">
                                      <Car className="h-4 w-4" /> {tdt.car}
                                    </span>
                                  )}
                                  {tdt.bus && (
                                    <span className="flex items-center gap-2 text-[12px] md:text-sm font-normal text-[#64748B]">
                                      <Bus className="h-4 w-4" /> {tdt.bus}
                                    </span>
                                  )}
                                </div>
                              ) : a.travel_distance && (
                                <div className="flex items-center gap-2 text-[12px] md:text-sm font-normal text-[#64748B]">
                                  <Clock className="h-4 w-4" /> {a.travel_distance}
                                </div>
                              );
                            })()}
                          </div>

                          {/* Block 4: Amenities */}
                          <div className="pt-3 pr-4">
                            <p className="text-[12px] md:text-[14px] font-medium text-[#1E293B] mb-2">Amenities</p>
                            <div className="flex flex-wrap gap-6 overflow-hidden max-h-6">
                              {amenities.map((amenity: string, idx: number) => {
                                const Icon = getAmenityIcon(amenity.toLowerCase());
                                return (
                                  <span key={idx} className="flex items-center gap-2 text-[12px] md:text-sm font-normal text-[#64748B] whitespace-nowrap">
                                    {Icon ? <Icon className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                                    {amenity}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                        </div>
                      </div>

                      {/* Bottom Section (Available Room Types) - Spans Full Width */}
                      <div className="mt-6 pb-6">
                        <div className="flex justify-between items-center mb-3">
                          <p className="text-[12px] md:text-[14px] font-medium text-[#1E293B]">Available Room Types</p>
                          {roomRents.length > 0 && (
                            <p className="text-[12px] md:text-sm font-bold text-[#1E293B]">1/{Math.max(1, Math.ceil(roomRents.length/4))}</p>
                          )}
                        </div>
                        
                        <div className="border border-gray-200 rounded-xl p-4">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-y-4 md:gap-y-0 md:divide-x divide-gray-200">
                            {roomRents.length > 0 ? roomRents.slice(0, 4).map((rent: any, idx: number) => (
                              <div key={idx} className="flex flex-col justify-center text-left bg-white md:px-4 md:first:pl-0 md:last:pr-0">
                                <p className="text-[12px] md:text-sm font-medium text-[#475569] mb-2 line-clamp-1">{rent.room_type}</p>
                                <div className="flex items-center gap-2 text-[#64748B] text-[12px] md:text-sm font-normal">
                                  <div className="bg-[#2F4F97]/10 p-1 rounded">
                                    <HomeIcon className="h-3.5 w-3.5 text-[#2F4F97]" />
                                  </div>
                                  <span>Around {(() => {
                                      const rentStr = String(rent.rent);
                                      const match = rentStr.match(/[\d,.]+/);
                                      if (match) {
                                        const num = parseFloat(match[0].replace(/,/g, ''));
                                        const formatted = formatCurrency(num);
                                        return rentStr.replace(match[0], formatted).replace(/MYR|RM/gi, '').trim();
                                      }
                                      return rentStr;
                                  })()}</span>
                                </div>
                              </div>
                            )) : availableRoomTypes.length > 0 ? availableRoomTypes.slice(0, 4).map((room: string, idx: number) => (
                              <div key={idx} className="flex flex-col justify-center text-left bg-white md:px-4 md:first:pl-0 md:last:pr-0">
                                <p className="text-[12px] md:text-sm font-medium text-[#475569] mb-2 line-clamp-1">{room}</p>
                                <div className="flex items-center gap-2 text-[#64748B] text-[12px] md:text-sm font-normal">
                                  <div className="bg-[#2F4F97]/10 p-1 rounded">
                                    <HomeIcon className="h-3.5 w-3.5 text-[#2F4F97]" />
                                  </div>
                                  <span>Around {formatCurrency(Number(a.price_per_month))}</span>
                                </div>
                              </div>
                            )) : (
                              <div className="col-span-2 md:col-span-4 flex items-center justify-center text-[12px] md:text-sm text-[#64748B] bg-white py-2">
                                Contact for availability and pricing
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                    </Card>
                  );
                })}
              </div>
            ) : <p className="text-gray-400 text-center py-10">No nearby accommodations listed yet.</p>}
          </div>
        </section>
      )}

      {/* Bottom CTA */}
      <section className="bg-[#2F4F97] py-10 mt-auto">
        <div className="w-full max-w-[1000px] mx-auto px-4 text-center">
          <h2 className="text-xl font-semibold text-white mb-2">Ready to Start Your Journey?</h2>
          <p className="text-white/90 text-sm mb-6">Fill in your details and our counsellors will guide you - completely free.</p>
          <Button size="lg" className="font-bold px-10 h-12" onClick={() => navigate(`/apply?universityId=${uni.id}`)}>Start Your Application</Button>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
