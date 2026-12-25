import { getApiUrl } from "../../lib/apiUrl";
import Link from "next/link";
import styles from "./EquipmentLoop.module.css";
import { optimizeCloudinaryUrl } from "../../lib/cloudinaryUrl";

const API = getApiUrl();
const backendOrigin = API.replace(/\/api\/?$/, "");

function getImageUrl(featuredImage) {
  if (!featuredImage) return "";
  const resolved = featuredImage.startsWith("http")
    ? featuredImage
    : `${backendOrigin}${featuredImage}`;
  return optimizeCloudinaryUrl(resolved, 480);
}

export default function EquipmentLoop({ equipments = [] }) {
  if (!equipments.length) return <p className={styles.empty}>No equipment found.</p>;

  return (
    <div className={styles.grid}>
      {equipments.map((equipment) => (
        <article key={equipment._id} className={styles.card}>
          <Link
            href={`/equipment/${equipment.slug}`}
            className={styles.imageLink}
            aria-label={`View ${equipment.title}`}
          >
            {equipment.featuredImage ? (
              <img
                src={getImageUrl(equipment.featuredImage)}
                alt={equipment.imageAlt || equipment.title}
                className={styles.image}
                loading="lazy"
              />
            ) : (
              <span className={styles.placeholder} aria-hidden="true" />
            )}
          </Link>
          <div className={styles.content}>
            <h3 className={styles.title}>
              <Link href={`/equipment/${equipment.slug}`}>{equipment.title}</Link>
            </h3>
          </div>
        </article>
      ))}
    </div>
  );
}
