import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import type { Swiper as SwiperType } from 'swiper';
import { Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { MediaCard } from '../components/MediaCard';
import type { Movie, Series } from '../types/media';

interface MediaCarouselSectionProps {
  title: string;
  subtitle?: string;
  items: Array<Movie | Series>;
  type: 'movie' | 'series';
  viewAllTo?: string;
  onQuickView?: (item: Movie | Series, type: 'movie' | 'series') => void;
}

export function MediaCarouselSection({
  title,
  subtitle,
  items,
  type,
  viewAllTo,
  onQuickView,
}: MediaCarouselSectionProps) {
  const swiperRef = useRef<SwiperType | null>(null);

  if (items.length === 0) return null;

  return (
    <section className="reveal-section py-10 sm:py-12">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Section Header */}
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-cinema text-2xl font-semibold tracking-wide text-white uppercase sm:text-3xl">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs text-[#AFAFAF] sm:text-sm">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => swiperRef.current?.slidePrev()}
                aria-label={`Scroll ${title} left`}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#101010] text-white transition-colors hover:border-[#D8B447] hover:text-[#D8B447]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => swiperRef.current?.slideNext()}
                aria-label={`Scroll ${title} right`}
                className="flex h-9 w-9 items-center justify-center rounded border border-white/15 bg-[#101010] text-white transition-colors hover:border-[#D8B447] hover:text-[#D8B447]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {viewAllTo && (
              <Link
                to={viewAllTo}
                className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#D8B447] uppercase transition-opacity hover:opacity-80 whitespace-nowrap"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Swiper Carousel — 6 cards on large desktop screens */}
        <Swiper
          modules={[Navigation]}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          spaceBetween={16}
          slidesPerView={2}
          breakpoints={{
            480: { slidesPerView: 2.3, spaceBetween: 16 },
            640: { slidesPerView: 3, spaceBetween: 18 },
            768: { slidesPerView: 4, spaceBetween: 18 },
            1024: { slidesPerView: 5, spaceBetween: 20 },
            1360: { slidesPerView: 6, spaceBetween: 20 },
          }}
          className="movie-love-swiper !overflow-visible sm:!overflow-hidden"
        >
          {items.map((item) => (
            <SwiperSlide key={item._id}>
              <MediaCard item={item} type={type} onQuickView={onQuickView} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}
