import { useEffect, useRef, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";

import { getConversation } from "../../services/directMessageService";
import { startCall } from "../../services/directCallService";

import UserAvatar from "../UserAvatar";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";

import styles from "../../css/chatAreaCss/ChatArea.module.css";
import type { DirectMessageResponseDto } from "../../types/message";

interface DirectMessageAreaProps {
  friendId: string;
  friendName?: string;
  friendImage?: string | null;
  token: string;
  connection: HubConnection | null;
  callConnection: HubConnection | null;
  onSendMessage: (friendId: string, content: string) => Promise<void>;
  onProfileClicked: (friendId: string) => void;
}

export default function DirectMessageArea({
  friendId,
  friendName,
  friendImage,
  token,
  connection,
  callConnection,
  onSendMessage,
  onProfileClicked
}: DirectMessageAreaProps) {
  const [messages, setMessages] = useState<DirectMessageResponseDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    setMessages([]);
    setLoading(true);
    setError(null);

    getConversation(token, friendId)
      .then(data => {
        if (cancelled) return;

        setMessages(prev => {
          const combined = new Map<number, DirectMessageResponseDto>();

          data.forEach(message => {
            combined.set(message.id, message);
          });

          prev.forEach(message => {
            if (
              message.senderId === friendId ||
              message.receiverId === friendId
            ) {
              combined.set(message.id, message);
            }
          });

          return Array.from(combined.values()).sort(
            (a, b) =>
              new Date(a.sentAt).getTime() -
              new Date(b.sentAt).getTime() ||
              a.id - b.id
          );
        });
      })
      .catch(error => {
        if (!cancelled) {
          setError("Failed to load conversation.");
          console.error(error);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [friendId, token]);

  useEffect(() => {
    if (!connection) return;

    const receiveMessage = (message: DirectMessageResponseDto) => {
      if (
        message.senderId !== friendId &&
        message.receiverId !== friendId
      ) {
        return;
      }

      setMessages(prev => {
        if (prev.some(m => m.id === message.id)) {
          return prev;
        }

        return [...prev, message].sort(
          (a, b) =>
            new Date(a.sentAt).getTime() -
            new Date(b.sentAt).getTime() ||
            a.id - b.id
        );
      });
    };

    connection.on("ReceiveMessage", receiveMessage);

    return () => {
      connection.off("ReceiveMessage", receiveMessage);
    };
  }, [connection, friendId]);

  useEffect(() => {
    const container = messagesRef.current;

    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, loading]);

  const handleSendMessage = async (content: string) => {
    await onSendMessage(friendId, content);
  };

  const handleCall = async (isVideoCall: boolean) => {
    if (!callConnection) return;

    try {
      const dto = await startCall(
        callConnection,
        friendId,
        isVideoCall
      );

      console.log(dto);
    } catch (error) {
      console.error("Failed to start call:", error);
    }
  };

  return (
    <div className={styles.chatArea}>
      <header className={styles.header}>
        <button
          type="button"
          className={styles.profileButton}
          onClick={() => onProfileClicked(friendId)}
        >
          <UserAvatar
            userName={friendName ?? "Friend"}
            image={friendImage}
            size={38}
          />

          <div className={styles.headerInfo}>
            <span className={styles.headerTitle}>
              {friendName ?? "Friend"}
            </span>

            <span className={styles.headerSubtitle}>
              Direct message
            </span>
          </div>
        </button>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.callButton}
            onClick={() => handleCall(false)}
            title="Start voice call"
            aria-label="Start voice call"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2
                19.79 19.79 0 0 1-8.63-3.07
                19.5 19.5 0 0 1-6-6
                19.79 19.79 0 0 1-3.07-8.67
                A2 2 0 0 1 4.11 2h3
                a2 2 0 0 1 2 1.72
                c.13.96.36 1.9.69 2.81
                a2 2 0 0 1-.45 2.11L8.09 9.91
                a16 16 0 0 0 6 6l1.27-1.26
                a2 2 0 0 1 2.11-.45
                c.91.33 1.85.56 2.81.69
                A2 2 0 0 1 22 16.92z"
              />
            </svg>
          </button>

          <button
            type="button"
            className={styles.callButton}
            onClick={() => handleCall(true)}
            title="Start video call"
            aria-label="Start video call"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="5"
                width="14"
                height="14"
                rx="2"
              />
              <path d="m16 10 6-4v12l-6-4" />
            </svg>
          </button>
        </div>
      </header>

      <div className={styles.messages} ref={messagesRef}>
        {loading ? (
          <div className={styles.stateText}>
            Loading conversation...
          </div>
        ) : error ? (
          <div className={styles.stateText}>
            {error}
          </div>
        ) : messages.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>Start a conversation</h3>
            <p>Send your first message below.</p>
          </div>
        ) : (
          <MessageList
            showAvatar
            messages={messages.map(message => ({
              id: message.id,
              content: message.content,
              isMine: message.senderId !== friendId,
              sentAt: message.sentAt,
              inviteCode: message.inviteCode,
              inviteServerName: message.inviteServerName,
              inviteServerImage: message.inviteServerImage,
              senderName: friendName ?? "Friend",
              senderImage:
                message.senderId === friendId
                  ? friendImage
                  : undefined
            }))}
          />
        )}
      </div>

      <MessageInput
        key={friendId}
        placeholder="Aa"
        onSendMessage={handleSendMessage}
        disabled={!connection}
      />
    </div>
  );
}
