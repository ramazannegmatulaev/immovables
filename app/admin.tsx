"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
  Upload,
  Star,
} from "lucide-react";
import {
  amount,
  period,
  kinds,
  deals,
  saleTypes,
  type Catalog,
  type Listing,
} from "./model";

type Photo = { url: string; file?: Blob };
async function resize(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.84),
  );
  if (!blob || blob.size > 2100000) throw new Error();
  return { url: URL.createObjectURL(blob), file: blob };
}

export default function Admin({
  data,
  update,
  prefs,
}: {
  data: Catalog;
  update: (d: Catalog) => void;
  prefs: boolean;
}) {
  const [page, setPage] = useState<"all" | "edit" | "profile" | "delete">(
    prefs ? "profile" : "all",
  );
  const [selected, setSelected] = useState<Listing>();
  const [deal, setDeal] = useState<string>(deals[0]);
  const [kind, setKind] = useState<string>(kinds[0]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, wait] = useState(false),
    [error, setError] = useState(""),
    [notice, notify] = useState("");
  const urls = useRef<string[]>([]);
  const body = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );
  function go(to: typeof page, item?: Listing) {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    setPage(to);
    setSelected(item);
    setDeal(item?.deal || deals[0]);
    setKind(item?.kind || kinds[0]);
    setPhotos(item?.photos.map((url) => ({ url })) || []);
    setError("");
    notify("");
    body.current?.closest("dialog")?.scrollTo(0, 0);
  }
  async function send(
    action: string,
    input: object,
    files: Photo[] = [],
    message = "Изменения сохранены",
  ) {
    if (busy) return;
    wait(true);
    setError("");
    notify("");
    const form = new FormData();
    form.set("action", action);
    form.set("data", JSON.stringify(input));
    files.forEach(({ file }, i) => {
      if (file) form.set("new-" + i, file, "photo.jpg");
    });
    try {
      const response = await fetch("/api/manage", {
        method: "POST",
        headers: { "X-Realtor": "manage" },
        body: form,
      });
      const json = (await response.json()) as Catalog & { error?: string };
      if (!response.ok) {
        setError(json.error || "Ошибка сохранения");
        return;
      }
      update(json);
      go("all");
      notify(message);
    } catch {
      setError(
        "Не удалось сохранить. Проверьте соединение и повторите попытку.",
      );
    } finally {
      wait(false);
    }
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const input = Object.fromEntries(form);
    if (page === "profile") return void send("profile", input);
    if (!photos.length) return setError("Добавьте фотографию объекта");
    void send(
      "save",
      {
        ...input,
        guests: input.guests || 0,
        saleType: input.saleType || undefined,
        id: selected?.id,
        visible: form.has("visible"),
        photos: photos.map((p, i) => (p.file ? "new-" + i : p.url)),
      },
      photos,
      selected
        ? "Объект обновлён"
        : form.has("visible")
          ? "Объект опубликован"
          : "Черновик сохранён",
    );
  }
  async function add(input: HTMLInputElement) {
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length + photos.length > 10)
      return setError("Можно добавить до 10 фотографий");
    wait(true);
    setError("");
    try {
      for (const file of files) {
        const photo = await resize(file);
        urls.current.push(photo.url);
        setPhotos((prev) => [...prev, photo]);
      }
    } catch {
      setError("Не удалось обработать фото. Выберите JPG, PNG или WebP.");
    } finally {
      wait(false);
    }
  }
  const p = data.profile,
    x = selected;
  const status = (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
    </>
  );
  const bottom = (
    <>
      {status}
      <div className="actions">
        <button type="submit" className="primary">
          {busy ? "Обработка…" : "Сохранить"}
        </button>
        <button type="button" className="light" onClick={() => go("all")}>
          Отмена
        </button>
      </div>
    </>
  );
  return (
    <div ref={body} className="pad admin">
      <h2>
        {page === "profile"
          ? "Настройки сайта"
          : page === "edit"
            ? x
              ? "Редактировать объект"
              : "Новый объект"
            : page === "delete"
              ? "Удалить объект?"
              : "Управление"}
      </h2>
      <fieldset disabled={busy}>
        {page === "all" && (
          <>
            <div className="actions">
              <button className="primary" onClick={() => go("edit")}>
                <Plus size={19} />
                Добавить объект
              </button>
              <button className="light" onClick={() => go("profile")}>
                Настройки сайта
              </button>
              {data.listings.some(
                (o) => o.visible && o.id.startsWith("demo-"),
              ) && (
                <button
                  className="light"
                  onClick={() =>
                    send(
                      "hide-examples",
                      {},
                      [],
                      "Примеры скрыты. Их можно вернуть по одному.",
                    )
                  }
                >
                  Скрыть примеры
                </button>
              )}
            </div>
            {!p.phone && !p.secondPhone && !p.telegram && (
              <p>
                Укажите телефон или Telegram в настройках сайта, чтобы клиенты
                могли с вами связаться.
              </p>
            )}
            {status}
            {data.listings.map((item) => (
              <div key={item.id} className="adminRow">
                <img alt="" src={item.photos[0]} />
                <div>
                  <strong>{item.title}</strong>
                  <small>
                    {amount(item.price)} ₽{period(item.deal)} ·{" "}
                    {item.visible ? "Опубликовано" : "Скрыто"}
                    {item.id.startsWith("demo-") ? " · Пример" : ""}
                  </small>
                </div>
                <div className="row">
                  <button
                    title={item.visible ? "Скрыть" : "Опубликовать"}
                    aria-label={item.visible ? "Скрыть" : "Опубликовать"}
                    onClick={() =>
                      send(
                        "save",
                        { ...item, visible: !item.visible },
                        [],
                        item.visible ? "Объект скрыт" : "Объект опубликован",
                      )
                    }
                  >
                    {item.visible ? <EyeOff /> : <Eye />}
                  </button>
                  <button
                    title="Редактировать"
                    aria-label="Редактировать"
                    onClick={() => go("edit", item)}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="Удалить"
                    aria-label="Удалить"
                    className="danger"
                    onClick={() => go("delete", item)}
                  >
                    <Trash2 />
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
        {page === "delete" && x && (
          <>
            <p>
              «{x.title}» и фотографии будут удалены без возможности
              восстановления.
            </p>
            {status}
            <div className="actions">
              <button
                className="primary red"
                onClick={() =>
                  send("delete", { id: x.id }, [], "Объект удалён")
                }
              >
                Удалить
              </button>
              <button className="light" onClick={() => go("all")}>
                Отмена
              </button>
            </div>
          </>
        )}
        {page === "profile" && (
          <form onSubmit={save}>
            <label>
              Название сайта
              <input
                name="brand"
                required
                maxLength={24}
                defaultValue={p.brand}
              />
            </label>
            <div className="pair">
              <label>
                Город
                <input
                  name="city"
                  required
                  maxLength={60}
                  defaultValue={p.city}
                />
              </label>
              <label>
                Город в заголовке
                <input
                  name="location"
                  required
                  maxLength={70}
                  defaultValue={p.location}
                  placeholder="в Сочи"
                />
              </label>
            </div>
            <label>
              О нас
              <textarea
                name="bio"
                maxLength={1200}
                required
                defaultValue={p.bio}
              />
            </label>
            <p>
              Укажите хотя бы один способ связи. Оба телефона будут видны в
              каталоге.
            </p>
            <div className="pair">
              <label>
                Первый риэлтор
                <input
                  name="name"
                  required
                  maxLength={60}
                  defaultValue={p.name}
                />
              </label>
              <label>
                Телефон первого риэлтора
                <input
                  name="phone"
                  type="tel"
                  maxLength={24}
                  placeholder="+7 (___) ___-__-__"
                  defaultValue={p.phone}
                />
              </label>
              <label>
                Второй риэлтор
                <input
                  name="secondName"
                  maxLength={60}
                  defaultValue={p.secondName}
                />
              </label>
              <label>
                Телефон второго риэлтора
                <input
                  name="secondPhone"
                  type="tel"
                  maxLength={24}
                  placeholder="+7 (___) ___-__-__"
                  defaultValue={p.secondPhone}
                />
              </label>
              <label>
                Telegram
                <input
                  name="telegram"
                  maxLength={33}
                  placeholder="@username"
                  defaultValue={p.telegram}
                />
              </label>
            </div>
            <label>
              Время для связи
              <input
                name="hours"
                maxLength={100}
                placeholder="Ежедневно с 9 до 19"
                defaultValue={p.hours}
              />
            </label>
            {bottom}
          </form>
        )}
        {page === "edit" && (
          <form onSubmit={save}>
            {x?.id.startsWith("demo-") && (
              <p>Это пример. Для реального объявления добавьте новый объект.</p>
            )}
            <label>
              Название объекта *
              <input
                name="title"
                required
                maxLength={85}
                defaultValue={x?.title}
                placeholder="Светлая квартира у парка"
              />
            </label>
            <div className="pair">
              <label>
                Тип объекта
                <select
                  name="kind"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                >
                  {kinds.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label>
                Тип сделки
                <select
                  name="deal"
                  value={deal}
                  onChange={(e) => setDeal(e.target.value)}
                >
                  {deals.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              {deal === "Продажа" && (
                <label>
                  Категория продажи
                  <select name="saleType" defaultValue={x?.saleType || ""}>
                    <option value="">Не указана</option>
                    {saleTypes.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Район *
                <input
                  name="district"
                  list="districts"
                  required
                  maxLength={60}
                  defaultValue={x?.district}
                />
                <datalist id="districts">
                  {[...new Set(data.listings.map((o) => o.district))].map(
                    (d) => (
                      <option key={d}>{d}</option>
                    ),
                  )}
                </datalist>
              </label>
              <label>
                Улица и дом *
                <input
                  name="address"
                  maxLength={150}
                  required
                  defaultValue={x?.address}
                />
              </label>
              <label>
                Цена, ₽ *
                <input
                  name="price"
                  type="number"
                  min="1"
                  max="99999999999"
                  required
                  defaultValue={x?.price}
                />
              </label>
              <label>
                Площадь, м² *
                <input
                  name="area"
                  type="number"
                  step=".01"
                  min=".01"
                  max="10000"
                  required
                  defaultValue={x?.area}
                />
              </label>
              <label>
                {kind === "Загородный дом" ? "Количество этажей *" : "Этаж *"}
                <input
                  name="floor"
                  required
                  maxLength={25}
                  defaultValue={x?.floor}
                  placeholder={kind === "Загородный дом" ? "2" : "4 из 9"}
                />
              </label>
              {kind !== "Коммерческое помещение" && (
                <label>
                  Количество гостей
                  <input
                    name="guests"
                    type="number"
                    min="0"
                    max="100"
                    defaultValue={x?.guests || ""}
                  />
                </label>
              )}
              <label>
                Залог
                <input
                  name="deposit"
                  maxLength={100}
                  defaultValue={x?.deposit}
                  placeholder="Без залога"
                />
              </label>
              <label>
                Комиссия
                <input
                  name="commission"
                  maxLength={100}
                  defaultValue={x?.commission}
                  placeholder="Без комиссии"
                />
              </label>
            </div>
            <label>
              Описание *
              <textarea
                name="description"
                required
                maxLength={3500}
                defaultValue={x?.description}
                placeholder="Планировка, спальные места, что есть рядом"
              />
            </label>
            <label>
              Удобства через запятую
              <input
                name="features"
                maxLength={500}
                defaultValue={x?.features}
                placeholder="Wi-Fi, Лифт, Парковка"
              />
            </label>
            <label>
              Условия и правила
              <textarea
                name="terms"
                maxLength={1200}
                defaultValue={x?.terms}
                placeholder="Срок аренды, заезд, выезд, дополнительные платежи"
              />
            </label>
            <label className="upload">
              <Upload size={19} />
              Добавить фото * ({photos.length} из 10)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => add(e.target)}
              />
            </label>
            {photos.length > 0 && (
              <>
                <small>Первое фото будет обложкой</small>
                <div className="thumbs">
                  {photos.map((p, i) => (
                    <div key={p.url}>
                      <img src={p.url} alt={"Фото " + (i + 1)} />
                      {!!i && (
                        <button
                          type="button"
                          aria-label="Сделать обложкой"
                          onClick={() =>
                            setPhotos([p, ...photos.filter((f) => f !== p)])
                          }
                        >
                          <Star size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label="Убрать фото"
                        onClick={() => setPhotos(photos.filter((f) => p !== f))}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
            <label className="checkbox">
              <input
                type="checkbox"
                name="visible"
                defaultChecked={x?.visible ?? true}
              />
              Показывать в каталоге
            </label>
            {bottom}
          </form>
        )}
      </fieldset>
    </div>
  );
}
