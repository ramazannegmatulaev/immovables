"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Heart,
  Phone,
  MapPin,
  ChevronDown,
  Search,
  LayoutGrid,
  List,
  ArrowDownUp,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Share2,
  Send,
  LockKeyhole,
  Settings2,
  Check,
  Building2,
  KeyRound,
  House,
  Scale,
  Wallet,
  MapPinned,
  Clock,
  UserRound,
  Maximize,
  Layers,
  UsersRound,
} from "lucide-react";
import {
  amount,
  period,
  deals,
  saleTypes,
  kinds,
  type Listing,
  type Catalog,
  type Profile,
} from "./model";
import Admin from "./admin";

type Panel =
  | "about"
  | "contact"
  | "manage"
  | "detail"
  | "menu"
  | "missing"
  | null;
const initialFilters = { deal: "", kind: "", district: "", min: "", max: "" };
type Filters = typeof initialFilters;
function Modal({
  children,
  close,
  wide = false,
}: {
  children: ReactNode;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      className={wide ? "wide" : ""}
      ref={ref}
      aria-label="Информация"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogBody">
        <button className="circle close" aria-label="Закрыть" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}

function FiltersBar({
  value,
  set,
  apply,
  districts,
}: {
  value: Filters;
  set: (v: Filters) => void;
  apply: () => void;
  districts: string[];
}) {
  const [open, toggle] = useState("");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) toggle("");
    }
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") toggle("");
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  const fields = [
    ["deal", "Тип сделки", <KeyRound key="d" />, [...deals, ...saleTypes]],
    ["kind", "Тип объекта", <Building2 key="k" />, kinds],
    ["district", "Район", <MapPin key="r" />, districts],
    ["price", "Цена, ₽", <Wallet key="p" />, []],
  ] as const;
  const cost = [
    value.min && "от " + amount(+value.min),
    value.max && "до " + amount(+value.max),
  ]
    .filter(Boolean)
    .join(" ");
  const invalid = !!value.max && +value.min > +value.max;
  return (
    <div ref={root} className="filters">
      {fields.map(([id, label, icon, options]) => {
        const current = id === "price" ? cost : value[id];
        return (
          <div key={id} className="field">
            <button
              className={"trigger " + (current ? "chosen" : "")}
              aria-expanded={open === id}
              title={current || label}
              onClick={() => toggle(open === id ? "" : id)}
            >
              {icon}
              <span>{current || label}</span>
              <ChevronDown size={17} />
            </button>
            {open === id &&
              (id === "price" ? (
                <form
                  className="pop cost"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!invalid) toggle("");
                  }}
                >
                  <strong>Цена в рублях{period(value.deal)}</strong>
                  <div className="pair">
                    {(["min", "max"] as const).map((key, i) => (
                      <input
                        key={key}
                        placeholder={i ? "До" : "От"}
                        aria-label={
                          i ? "Максимальная цена" : "Минимальная цена"
                        }
                        inputMode="numeric"
                        value={value[key]}
                        onChange={(e) =>
                          set({
                            ...value,
                            [key]: e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 11),
                          })
                        }
                      />
                    ))}
                  </div>
                  {invalid && (
                    <small className="error">Минимум больше максимума</small>
                  )}
                  <button className="primary" disabled={invalid}>
                    Готово
                  </button>
                </form>
              ) : (
                <div className={"pop " + id}>
                  {["", ...options].map((option) => (
                    <button
                      key={option}
                      className={
                        id === "deal" && saleTypes.some((t) => t === option)
                          ? "saleChoice"
                          : ""
                      }
                      onClick={() => {
                        set({ ...value, [id]: option });
                        toggle("");
                      }}
                    >
                      {option ||
                        (id === "district"
                          ? "Все районы"
                          : id === "kind"
                            ? "Все объекты"
                            : "Все сделки")}
                      {current === option && <Check size={17} />}
                    </button>
                  ))}
                </div>
              ))}
          </div>
        );
      })}
      <button
        className="primary search"
        onClick={() => {
          if (invalid) return toggle("price");
          toggle("");
          apply();
        }}
      >
        <Search size={21} />
        Найти
      </button>
    </div>
  );
}

function AgentPhones({ p }: { p: Profile }) {
  const people = [
    { name: p.name, phone: p.phone },
    { name: p.secondName, phone: p.secondPhone },
  ];
  return (
    <div className="agents">
      {people.map(({ name, phone }, index) => {
        if (!phone) return null;
        const number = phone.replace(/[^\d+]/g, "");
        const label = number.replace(
          /^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/,
          "+7 ($1) $2-$3-$4",
        );
        return (
          <a key={index} href={"tel:" + number} className="agent">
            <span className="roundIcon">
              <Phone size={19} />
            </span>
            <span>
              <strong>{name}</strong>
              <span>{label}</span>
            </span>
          </a>
        );
      })}
    </div>
  );
}

function Services({ contact }: { contact: () => void }) {
  const services = [
    {
      icon: House,
      title: "Купля-продажа",
      text: "Поможем купить или продать вторичное жильё, подобрать квартиру в новостройке и оформить переуступку прав.",
    },
    {
      icon: KeyRound,
      title: "Аренда и сдача",
      text: "Подберём квартиру, загородный дом или коммерческое помещение для аренды. Собственникам поможем найти арендаторов.",
    },
    {
      icon: Scale,
      title: "Полное юридическое сопровождение",
      text: "Проверим юридическую чистоту сделки и документы сторон. Поможем согласовать условия договора и сопроводим сделку до завершения.",
    },
  ];
  return (
    <section id="services">
      <h2>Наши услуги</h2>
      <div className="serviceGrid">
        {services.map(({ icon: Icon, title, text }) => (
          <div key={title}>
            <div className="roundIcon">
              <Icon />
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
      <button className="primary" onClick={contact}>
        <Phone size={18} />
        Обсудить задачу с риэлтором
      </button>
    </section>
  );
}

function Contact({
  p,
  about,
  admin,
  manage,
  item,
}: {
  p: Profile;
  about: boolean;
  admin: boolean;
  manage: () => void;
  item?: Listing;
}) {
  const url = item ? location.origin + "/?object=" + item.id : "";
  return (
    <div className="pad">
      <div className="roundIcon">{about ? <UserRound /> : <Phone />}</div>
      <h2>{about ? "О нас" : "Связаться с риэлтором"}</h2>
      {about && (
        <h3>
          {p.brand} · {p.city}
        </h3>
      )}
      {about && <p>{p.bio}</p>}
      {item && <p>По объекту «{item.title}»</p>}
      {p.hours && (
        <p className="row">
          <Clock size={18} />
          {p.hours}
        </p>
      )}
      <AgentPhones p={p} />
      {p.telegram && (
        <a
          className="light contact"
          target="_blank"
          rel="noopener noreferrer"
          href={
            "https://t.me/" +
            p.telegram.replace(/^@/, "") +
            (item
              ? "?text=" +
                encodeURIComponent(
                  "Здравствуйте! Интересует " + item.title + " " + url,
                )
              : "")
          }
        >
          <Send size={18} />
          Написать в Telegram
        </a>
      )}
      {!p.phone && !p.secondPhone && !p.telegram && (
        <>
          <p>Контакты пока не указаны.</p>
          {admin && (
            <button className="primary" onClick={manage}>
              Добавить контакты
            </button>
          )}
        </>
      )}
    </div>
  );
}
function Photo({
  x,
  liked,
  like,
  detail = false,
}: {
  x: Listing;
  liked: boolean;
  like: () => void;
  detail?: boolean;
}) {
  const [index, show] = useState(0);
  const n = x.photos.length;
  const touch = useRef(0);
  function step(d: number) {
    show((i) => (i + d + n) % n);
  }
  return (
    <div
      className="photo"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const d = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(d) > 45) step(d < 0 ? 1 : -1);
      }}
    >
      <img
        src={x.photos[index] || x.photos[0]}
        alt={x.title}
        loading={detail ? "eager" : "lazy"}
      />
      <span className="tag">{x.deal}</span>
      <button
        className={"circle fav " + (liked ? "liked" : "")}
        aria-pressed={liked}
        aria-label={liked ? "Убрать из избранного" : "В избранное"}
        onClick={like}
      >
        <Heart size={20} fill={liked ? "currentColor" : "none"} />
      </button>
      {n > 1 && (
        <>
          <button
            className="circle prev"
            aria-label="Предыдущее фото"
            onClick={() => step(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="circle next"
            aria-label="Следующее фото"
            onClick={() => step(1)}
          >
            <ChevronRight />
          </button>
          <div className="dots">
            {x.photos.map((src, i) => (
              <i key={src} className={index === i ? "current" : ""} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Price({ x }: { x: Listing }) {
  return (
    <div className="price">
      {amount(x.price)} ₽<span>{period(x.deal)}</span>
    </div>
  );
}
function Info({ x }: { x: Listing }) {
  return (
    <div className="info">
      <span>
        <Maximize />
        {amount(x.area)} м²
      </span>
      <span>
        <Layers />
        {x.floor} эт.
      </span>
      {!!x.guests && (
        <span>
          <UsersRound />
          {x.guests} чел.
        </span>
      )}
    </div>
  );
}
function Details({
  x,
  p,
  contact,
  liked,
  like,
}: {
  x: Listing;
  p: Profile;
  contact: () => void;
  liked: boolean;
  like: () => void;
}) {
  const [copy, setCopy] = useState("");
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopy("Ссылка скопирована");
    } catch {
      setCopy(location.href);
    }
  }
  return (
    <>
      <Photo x={x} liked={liked} like={like} detail />
      <div className="pad details">
        <Price x={x} />
        <h2>{x.title}</h2>
        <a
          className="row address"
          href={
            "https://yandex.ru/maps/?text=" +
            encodeURIComponent(p.city + ", " + x.address)
          }
          target="_blank"
          rel="noopener noreferrer"
        >
          <MapPinned size={18} />
          {p.city}, {x.district}, {x.address}
        </a>
        <Info x={x} />
        <div className="actions">
          <button className="primary" onClick={contact}>
            <Phone size={18} />
            Связаться
          </button>
          <button className="light" onClick={share}>
            <Share2 size={18} />
            Поделиться
          </button>
        </div>
        {copy && <p role="status">{copy}</p>}
        <h3>
          {x.kind}
          {x.saleType && " · " + x.saleType}
        </h3>
        <p>{x.description}</p>
        <div className="chips">
          {x.features
            .split(",")
            .filter(Boolean)
            .map((s, i) => (
              <span key={i}>{s.trim()}</span>
            ))}
        </div>
        {(x.terms || x.deposit || x.commission) && <h3>Условия</h3>}
        {x.deposit && <p>Залог — {x.deposit}</p>}
        {x.commission && <p>Комиссия — {x.commission}</p>}
        <p>{x.terms}</p>
        {x.id.startsWith("demo-") && (
          <small>
            Демонстрационное объявление. Адрес, цена и иллюстрации приведены для
            примера.
          </small>
        )}
      </div>
    </>
  );
}

export default function Home({
  initial,
  signIn,
}: {
  initial: Catalog;
  signIn: string;
}) {
  const [data, setData] = useState(initial);
  const { listings, profile: p, admin, signedIn } = data;
  const [panel, setPanel] = useState<Panel>(null),
    [selection, pick] = useState(""),
    [prefs, setPrefs] = useState(false);
  const [likes, setLikes] = useState<string[]>([]),
    [favorite, setFavorite] = useState(false);
  const [filters, setFilters] = useState(initialFilters),
    [applied, setApplied] = useState(initialFilters);
  const [sort, setSort] = useState("new"),
    [list, setList] = useState(false);
  const visible = listings.filter((x) => x.visible);
  const selected = visible.find((x) => x.id === selection);
  const liked = (x: Listing) => likes.includes(x.id);
  function like(x: Listing) {
    const next = liked(x)
      ? likes.filter((id) => id !== x.id)
      : [...likes, x.id];
    setLikes(next);
    try {
      localStorage.setItem("saved", JSON.stringify(next));
    } catch {}
  }
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("saved") || "[]");
      if (Array.isArray(saved)) setLikes(saved);
    } catch {}
    const sync = () => {
      const q = new URLSearchParams(location.search),
        id = q.get("object");
      pick(id || "");
      setPanel(
        id
          ? listings.some((x) => x.visible && x.id === id)
            ? "detail"
            : "missing"
          : q.has("manage")
            ? "manage"
            : null,
      );
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function open(type: Panel, id = "") {
    pick(id);
    setPanel(type);
    setPrefs(false);
    if (type === "detail") history.pushState(null, "", "/?object=" + id);
    else if (location.search) history.replaceState(null, "", "/");
  }
  function manage() {
    open("manage");
    setPrefs(true);
  }
  function reset() {
    setFilters(initialFilters);
    setApplied(initialFilters);
  }
  function jump(id = "catalog") {
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }),
    );
  }
  function catalog(fav: boolean) {
    open(null);
    reset();
    setFavorite(fav);
    jump();
  }
  const f = applied;
  const results = visible.filter(
    (x) =>
      (!favorite || liked(x)) &&
      (!f.kind || x.kind === f.kind) &&
      (!f.deal || x.deal === f.deal || x.saleType === f.deal) &&
      (!f.district || x.district === f.district) &&
      x.price >= +f.min &&
      (!f.max || x.price <= +f.max),
  );
  if (sort !== "new")
    results.sort((a, b) =>
      sort === "asc" ? a.price - b.price : b.price - a.price,
    );
  const count = visible.filter(liked).length;
  const nav = (
    <>
      <button
        className={!favorite ? "active" : ""}
        onClick={() => catalog(false)}
      >
        Каталог
      </button>
      <button
        onClick={() => {
          open(null);
          jump("services");
        }}
      >
        Услуги
      </button>
      <button onClick={() => open("about")}>О нас</button>
      <button onClick={() => open("contact")}>Контакты</button>
    </>
  );
  const logo = (
    <a href="/" className="brand">
      <img src="/favicon.svg" alt="" />
      {p.brand}
    </a>
  );
  const rights = admin ? (
    <button className="row" onClick={() => open("manage")}>
      <Settings2 size={17} />
      Управление
    </button>
  ) : !signedIn ? (
    <a className="row" href={signIn} target="_top">
      <LockKeyhole size={15} />
      Вход для риэлтора
    </a>
  ) : null;
  return (
    <div className="wrap">
      <header>
        {logo}
        <nav>{nav}</nav>
        <div className="tools">
          <button
            className={"row saved " + (favorite ? "active" : "")}
            aria-label="Избранное"
            onClick={() => catalog(!favorite)}
          >
            <Heart size={21} fill={favorite ? "currentColor" : "none"} />
            <span>Избранное</span>
            {count > 0 && <b>{count}</b>}
          </button>
          <button
            className="primary call"
            aria-label="Связаться"
            onClick={() => open("contact")}
          >
            <Phone size={18} />
            <span>Связаться</span>
          </button>
          <button
            className="hamburger"
            aria-label="Меню"
            onClick={() => open("menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>Недвижимость {p.location.replace(/^([вВ]о?) /, "$1\u00a0")}</h1>
            <p>Покупка, продажа и аренда недвижимости</p>
          </div>
          <FiltersBar
            value={filters}
            set={setFilters}
            apply={() => {
              setApplied(filters);
              setFavorite(false);
              jump();
            }}
            districts={Array.from(new Set(visible.map((x) => x.district)))}
          />
        </section>
        <section id="catalog">
          <div className="heading">
            <h2>
              {favorite ? "Избранное" : "Каталог объектов"}{" "}
              <span>{results.length}</span>
            </h2>
            <div className="sort">
              <label>
                <ArrowDownUp size={18} />
                <span>
                  {
                    {
                      new: "Сначала новые",
                      asc: "Сначала дешевле",
                      desc: "Сначала дороже",
                    }[sort]
                  }
                </span>
                <ChevronDown size={16} />
                <select
                  aria-label="Сортировка"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="new">Сначала новые</option>
                  <option value="asc">Сначала дешевле</option>
                  <option value="desc">Сначала дороже</option>
                </select>
              </label>
              <div className="views">
                {[false, true].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={list === v}
                    aria-label={v ? "Списком" : "Сеткой"}
                    onClick={() => setList(v)}
                  >
                    {v ? <List size={21} /> : <LayoutGrid size={19} />}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {(favorite || Object.values(f).some(Boolean)) && (
            <div className="chips reset">
              {Object.values({
                ...f,
                min: f.min && "от " + amount(+f.min) + " ₽",
                max: f.max && "до " + amount(+f.max) + " ₽",
              })
                .filter(Boolean)
                .map((v, i) => (
                  <span key={i}>{v}</span>
                ))}
              <button className="row" onClick={() => catalog(false)}>
                <X size={16} />
                {favorite ? "Все объекты" : "Сбросить фильтры"}
              </button>
            </div>
          )}
          <div className={"grid " + (list ? "list" : "")}>
            {results.map((x) => (
              <article key={x.id}>
                <Photo x={x} liked={liked(x)} like={() => like(x)} />
                <div className="caption">
                  <Price x={x} />
                  <h3>
                    <a
                      href={"/?object=" + x.id}
                      onClick={(e) => {
                        if (!e.metaKey && !e.ctrlKey) {
                          e.preventDefault();
                          open("detail", x.id);
                        }
                      }}
                    >
                      {x.title}
                    </a>
                  </h3>
                  <div className="row address">
                    <MapPin size={16} />
                    {x.district}, {x.address}
                  </div>
                  <Info x={x} />
                  {x.saleType && <small className="market">{x.saleType}</small>}
                </div>
              </article>
            ))}
          </div>
          {!results.length && (
            <div className="empty">
              <h3>
                {favorite
                  ? "В избранном пока пусто"
                  : !visible.length
                    ? "Пока нет доступных объектов"
                    : "По этим параметрам ничего не нашлось"}
              </h3>
              <p>
                {favorite
                  ? "Нажмите на сердце у понравившегося объявления."
                  : visible.length
                    ? "Попробуйте другой район или измените цену."
                    : "Свяжитесь с риэлтором для подбора недвижимости."}
              </p>
              <button
                className="primary"
                onClick={() =>
                  visible.length ? catalog(false) : open("contact")
                }
              >
                {visible.length ? "Показать все объекты" : "Связаться"}
              </button>
            </div>
          )}
        </section>
        <Services contact={() => open("contact")} />
      </main>
      <footer>
        {logo}
        <button onClick={() => open("about")}>О нас</button>
        {p.phone || p.secondPhone ? (
          <AgentPhones p={p} />
        ) : (
          <button onClick={() => open("contact")}>Контакты</button>
        )}
        {rights}
      </footer>
      {visible.some((x) => x.id.startsWith("demo-")) && (
        <small className="demo">
          В каталоге есть демонстрационные объекты. Их цены, адреса и
          изображения приведены для примера.
        </small>
      )}
      {panel && (
        <Modal
          key={panel}
          close={() => open(null)}
          wide={panel === "manage" || panel === "detail"}
        >
          {panel === "menu" && (
            <div className="pad mobileMenu">
              {nav}
              {rights}
            </div>
          )}
          {(panel === "about" || panel === "contact") && (
            <Contact
              p={p}
              about={panel === "about"}
              item={selected}
              admin={admin}
              manage={manage}
            />
          )}
          {panel === "detail" && selected && (
            <Details
              x={selected}
              p={p}
              contact={() => open("contact", selected.id)}
              liked={liked(selected)}
              like={() => like(selected)}
            />
          )}
          {panel === "missing" && (
            <div className="pad">
              <h2>Объект недоступен</h2>
              <button className="primary" onClick={() => catalog(false)}>
                В каталог
              </button>
            </div>
          )}
          {panel === "manage" &&
            (admin ? (
              <Admin data={data} update={setData} prefs={prefs} />
            ) : (
              <div className="pad">
                <h2>Управление сайтом</h2>
                {signedIn ? (
                  <p>Доступ есть только у владельца сайта.</p>
                ) : (
                  <a href={signIn} target="_top" className="primary">
                    Войти через ChatGPT
                  </a>
                )}
              </div>
            ))}
        </Modal>
      )}
    </div>
  );
}
