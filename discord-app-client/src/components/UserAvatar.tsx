import { useState } from "react";
import styles from "../css/UserAvatar.module.css";

interface UserAvatarProps {
  userName: string;
  image?: string | null;
  size?: number;
}

export default function UserAvatar({
  userName,
  image,
  size = 36
}: UserAvatarProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);

  const showImage = !!image && failedImage !== image;

  return (
    <div
      className={styles.avatar}
      style={{ width: size, height: size }}
    >
      {showImage ? (
        <img
          src={image}
          alt={userName}
          onError={() => setFailedImage(image!)}
        />
      ) : (
        <span>{userName.charAt(0).toUpperCase()}</span>
      )}
    </div>
  );
}
