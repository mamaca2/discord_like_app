import {
  useState,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent
} from "react";

import { ServerList } from "../ServerList";
import FriendsBar from "../FriendsBar";
import DirectMessageArea from "../chatAreas/DirectMessageArea";
import { SearchBar } from "../SearchBar";
import ServerBar from "../ServerBar";
import ServerMembersBar from "../ServerMembersBar";
import IncomingCall from "../calls/IncomingCall";
import ActiveCall from "../calls/ActiveCall";

import {
  getUserServers,
  createServer,
  getServerChats,
  createServerChat,
  inviteFriendToServer,
  getServerMembers,
} from "../../services/serverService";

import { getUserFriends } from "../../services/friendsService";

import {
  acceptFriendRequest,
  declineFriendRequest,
  getIncomingFriendRequests,
  getOutgoingFriendRequests
} from "../../services/friendRequestService";

import { useDirectCall } from "../../hooks/useDirectCall";

import styles from "../../css/MainPageCss/MainPage.module.css";
import middleStyles from "../../css/MiddleBar.module.css";

import { FriendRequests } from "../FriendRequests";
import Settings from "../Settings";

import * as signalR from "@microsoft/signalr";
import ServerChatArea from "../chatAreas/ServerChatArea";

import type {
  ServerChatDto,
  ServerDto,
  ServerMemberDto,
  ServerVoiceChannelDto
} from "../../types/server";

import type { FriendDto } from "../../types/friend";
import type { FriendRequestDto } from "../../types/friendRequest";

interface MainPageProps {
  token: string;
  onLogout: () => void;
}

type ActiveBar = "friends" | "server" | "search";

type ActiveContent =
  | { type: "chat"; friendId: string }
  | { type: "serverChat"; chat: ServerChatDto }
  | { type: "friendRequests" }
  | { type: "settings" }
  | { type: "empty" };

const MIN_MEMBERS_WIDTH = 180;
const MAX_MEMBERS_WIDTH = 450;

export default function MainPage({
  token,
  onLogout
}: MainPageProps) {
  const [activeServerId, setActiveServerId] =
    useState<number | null>(null);

  const [activeBar, setActiveBar] =
    useState<ActiveBar>("friends");

  const [activeContent, setActiveContent] =
    useState<ActiveContent>({
      type: "empty"
    });

  const activeFriendId =
    activeContent.type === "chat"
      ? activeContent.friendId
      : null;

  const [servers, setServers] = useState<ServerDto[]>([]);
  const [friends, setFriends] = useState<FriendDto[]>([]);

  const selectedFriend = friends.find(
    friend => friend.id === activeFriendId
  );

  const [incomingFriendRequests, setIncomingFriendRequests] =
    useState<FriendRequestDto[]>([]);

  const [outgoingFriendRequests, setOutgoingFriendRequests] =
    useState<FriendRequestDto[]>([]);

  const [chatsByServer, setChatsByServer] = useState<
    Map<number, ServerChatDto[]>
  >(new Map());

  const [voiceChannelsByServer, setVoiceChannelsByServer] =
    useState<Map<number, ServerVoiceChannelDto[]>>(new Map());

  const [selectedVoiceChannelId, setSelectedVoiceChannelId] =
    useState<number | null>(null);

  const [serverMembers, setServerMembers] =
    useState<ServerMemberDto[]>([]);

  const [membersLoading, setMembersLoading] = useState(false);

  const [membersError, setMembersError] =
    useState<string | null>(null);

  const [membersWidth, setMembersWidth] = useState(240);

  const layoutRef = useRef<HTMLDivElement>(null);

  const resizeRef = useRef<{
    startX: number;
    startWidth: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [connection, setConnection] =
    useState<signalR.HubConnection | null>(null);

  const {
    callConnection,
    incomingCall,
    currentCall,
    remoteStream,
    handleAcceptCall,
    handleRejectCall,
    handleEndCall
  } = useDirectCall(token);

  const caller = friends.find(
    friend => friend.id === incomingCall?.callerId
  );

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        setIsLoading(true);
        setError(null);

        const [
          userServers,
          userFriends,
          incoming,
          outgoing
        ] = await Promise.all([
          getUserServers(token),
          getUserFriends(token),
          getIncomingFriendRequests(token),
          getOutgoingFriendRequests(token)
        ]);

        if (isMounted) {
          setServers(userServers);
          setFriends(userFriends);
          setIncomingFriendRequests(incoming);
          setOutgoingFriendRequests(outgoing);
        }

        const results = await Promise.all(
          userServers.map(async server => {
            const [chats, voiceChannels] = await Promise.all([
              getServerChats(token, server.id),
              getServerVoiceChannels(token, server.id)
            ]);

            return {
              serverId: server.id,
              chats,
              voiceChannels
            };
          })
        );

        if (isMounted) {
          setChatsByServer(
            new Map(
              results.map(result => [
                result.serverId,
                result.chats
              ] as const)
            )
          );

          setVoiceChannelsByServer(
            new Map(
              results.map(result => [
                result.serverId,
                result.voiceChannels
              ] as const)
            )
          );
        }
      } catch (error) {
        if (isMounted) {
          setError(
            error instanceof Error
              ? error.message
              : "Failed to load data"
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      isMounted = false;
    };
  }, [token]);

  useEffect(() => {
    if (activeServerId === null) {
      setServerMembers([]);
      setMembersLoading(false);
      setMembersError(null);
      return;
    }

    let cancelled = false;

    setServerMembers([]);
    setMembersLoading(true);
    setMembersError(null);

    getServerMembers(token, activeServerId)
      .then(members => {
        if (!cancelled) {
          setServerMembers(members);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setMembersError(
            error instanceof Error
              ? error.message
              : "Failed to load server members"
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setMembersLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, activeServerId]);

  useEffect(() => {
    let cancelled = false;

    const hub = new signalR.HubConnectionBuilder()
      .withUrl("/hubs/direct-messages", {
        accessTokenFactory: () => token
      })
      .withAutomaticReconnect()
      .build();

    const startPromise = hub.start()
      .then(() => {
        if (!cancelled) {
          console.log("SignalR connected");
          setConnection(hub);
        }
      })
      .catch(error => {
        if (!cancelled) {
          console.error(
            "SignalR connection failed:",
            error
          );
        }
      });

    return () => {
      cancelled = true;
      void startPromise.then(() => hub.stop());
    };
  }, [token]);

  const handleSelectFriends = () => {
    setActiveBar("friends");
    setActiveServerId(null);

    setActiveContent(current =>
      current.type === "serverChat"
        ? { type: "empty" }
        : current
    );
  };

  const handleSelectServer = (serverId: number) => {
    setActiveServerId(serverId);
    setActiveBar("server");
    setActiveContent({ type: "empty" });
  };

  const handleSelectFriend = (friendId: string) => {
    setActiveBar("friends");
    setActiveServerId(null);
    setActiveContent({ type: "chat", friendId });
  };

  const handleAddFriendClicked = () => {
    setActiveBar("search");
  };

  const handleShowingFriendRequests = () => {
    setActiveContent({ type: "friendRequests" });
  };

  const handleServerIconClicked = () => {
    setActiveContent({ type: "settings" });
  };

  const handleSelectChat = (chat: ServerChatDto) => {
    setActiveContent({ type: "serverChat", chat });
  };

  const appendOutgoingFriendRequests = (
    request: FriendRequestDto
  ) => {
    setOutgoingFriendRequests(prev => [
      ...prev,
      request
    ]);
  };

  const handleAcceptRequest = async (
    requestId: number
  ) => {
    await acceptFriendRequest(token, requestId);

    setIncomingFriendRequests(prev =>
      prev.filter(request => request.id !== requestId)
    );

    try {
      const updatedFriends = await getUserFriends(token);

      setFriends(updatedFriends);
    } catch (error) {
      console.error("Failed to refresh friends:", error);
    }
  };

  const handleDeclineRequest = async (
    requestId: number
  ) => {
    await declineFriendRequest(token, requestId);

    setIncomingFriendRequests(prev =>
      prev.filter(request => request.id !== requestId)
    );
  };

  const handleCancelRequest = async (
    requestId: number
  ) => {
    await declineFriendRequest(token, requestId);

    setOutgoingFriendRequests(prev =>
      prev.filter(request => request.id !== requestId)
    );
  };

  const handleAddServer = async (
    name: string,
    image: File | null
  ) => {
    try {
      const serverDto = await createServer(
        token,
        name,
        image
      );

      setServers(prev => [...prev, serverDto]);
    } catch (error) {
      console.error("Failed to create server:", error);
    }
  };

  const handleSendMessage = async (
    friendId: string,
    content: string
  ) => {
    if (
      connection?.state !==
      signalR.HubConnectionState.Connected
    ) {
      throw new Error("SignalR is not connected");
    }

    await connection.invoke("SendMessage", {
      receiverId: friendId,
      content: content
    });
  };

  const handleAddChat = async (name: string) => {
    if (activeServerId === null) return;

    const serverId = activeServerId;

    const newChat = await createServerChat(
      token,
      serverId,
      name
    );

    setChatsByServer(prev => {
      const updated = new Map(prev);
      const chats = updated.get(serverId) ?? [];

      updated.set(serverId, [
        ...chats,
        newChat
      ]);

      return updated;
    });
  };

  const handleAddVoiceChannel = async (name: string) => {
    if (activeServerId === null) return;

    const serverId = activeServerId;

    await createServerVoiceChannel(token, serverId, name);

    const voiceChannels = await getServerVoiceChannels(
      token,
      serverId
    );

    setVoiceChannelsByServer(prev => {
      const updated = new Map(prev);

      updated.set(serverId, voiceChannels);

      return updated;
    });
  };

  const handleJoinVoiceChannel = (
    channel: ServerVoiceChannelDto
  ) => {
    if (selectedVoiceChannelId === channel.id) return;

    setSelectedVoiceChannelId(channel.id);
  };

  const handleInviteFriend = async (
    friendId: string
  ) => {
    if (activeServerId === null) return;

    await inviteFriendToServer(
      token,
      activeServerId,
      friendId
    );
  };

  const limitWidth = (width: number) => {
    const layoutWidth =
      layoutRef.current?.clientWidth ?? 0;

    const maxWidth = layoutWidth
      ? Math.max(
          MIN_MEMBERS_WIDTH,
          Math.min(
            MAX_MEMBERS_WIDTH,
            layoutWidth - 300
          )
        )
      : MAX_MEMBERS_WIDTH;

    return Math.max(
      MIN_MEMBERS_WIDTH,
      Math.min(maxWidth, width)
    );
  };

  const handleResizeStart = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    event.preventDefault();

    resizeRef.current = {
      startX: event.clientX,
      startWidth: membersWidth
    };

    event.currentTarget.setPointerCapture(
      event.pointerId
    );
  };

  const handleResizeMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (!resizeRef.current) return;

    const difference =
      resizeRef.current.startX - event.clientX;

    setMembersWidth(
      limitWidth(
        resizeRef.current.startWidth + difference
      )
    );
  };

  const handleResizeEnd = () => {
    resizeRef.current = null;
  };

  if (isLoading) {
    return (
      <div className={styles.container}>
        Loading...
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <p>{error}</p>

        <button onClick={onLogout}>
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {incomingCall && (
        <IncomingCall
          call={incomingCall}
          callerName={caller?.userName ?? "Unknown user"}
          callerImage={caller?.image}
          onAccept={handleAcceptCall}
          onReject={handleRejectCall}
        />
      )}

      <ServerList
        servers={servers}
        activeServerId={activeServerId}
        activeBar={activeBar}
        onSelectFriends={handleSelectFriends}
        onSelectServer={handleSelectServer}
        onSettingsClick={handleServerIconClicked}
        onAddServer={handleAddServer}
      />

      <aside className={middleStyles.middleBar}>
        {activeBar === "friends" && (
          <FriendsBar
            friends={friends}
            activeFriendId={activeFriendId}
            onSelectFriend={handleSelectFriend}
            onAddFriend={handleAddFriendClicked}
            onShowRequests={handleShowingFriendRequests}
          />
        )}

        {activeBar === "search" && (
          <SearchBar
            token={token}
            friends={friends}
            incomingRequests={incomingFriendRequests}
            outgoingRequests={outgoingFriendRequests}
            appendOutgoingFriendRequests={
              appendOutgoingFriendRequests
            }
            onAcceptRequest={handleAcceptRequest}
            onDeclineRequest={handleDeclineRequest}
            onCancelRequest={handleCancelRequest}
          />
        )}

        {activeBar === "server" && activeServerId !== null && (
          <ServerBar
            key={activeServerId}
            chats={chatsByServer.get(activeServerId) ?? []}
            voiceChannels={
              voiceChannelsByServer.get(activeServerId) ?? []
            }
            friends={friends}
            onAddChat={handleAddChat}
            onSelectChat={handleSelectChat}
            onAddVoiceChannel={handleAddVoiceChannel}
            onJoinVoiceChannel={handleJoinVoiceChannel}
            onInviteFriend={handleInviteFriend}
          />
        )}
      </aside>

      <div
        ref={layoutRef}
        className={styles.contentLayout}
      >
        <div className={styles.contentMain}>
          {currentCall && (
            <ActiveCall
              call={currentCall}
              remoteStream={remoteStream}
              onEndCall={handleEndCall}
            />
          )}

          {activeContent.type === "friendRequests" && (
            <FriendRequests
              incomingRequests={incomingFriendRequests}
              outgoingRequests={outgoingFriendRequests}
              onAccept={handleAcceptRequest}
              onDecline={handleDeclineRequest}
            />
          )}

          {activeContent.type === "settings" && (
            <Settings onLogout={onLogout} />
          )}

          {activeContent.type === "chat" && (
            <DirectMessageArea
              key={activeContent.friendId}
              friendId={activeContent.friendId}
              friendName={selectedFriend?.userName}
              friendImage={selectedFriend?.image}
              token={token}
              connection={connection}
              callConnection={callConnection}
              onSendMessage={handleSendMessage}
              onProfileClicked={handleSelectFriend}
            />
          )}

          {activeContent.type === "serverChat" && (
            <ServerChatArea
              key={activeContent.chat.id}
              chat={activeContent.chat}
              token={token}
              serverMembers={serverMembers}
            />
          )}
        </div>

        {activeBar === "server" &&
          activeServerId !== null && (
            <>
              <div
                className={styles.resizeHandle}
                role="separator"
                aria-label="Resize members sidebar"
                aria-orientation="vertical"
                aria-valuemin={MIN_MEMBERS_WIDTH}
                aria-valuemax={MAX_MEMBERS_WIDTH}
                aria-valuenow={membersWidth}
                tabIndex={0}
                onPointerDown={handleResizeStart}
                onPointerMove={handleResizeMove}
                onPointerUp={handleResizeEnd}
                onPointerCancel={handleResizeEnd}
                onKeyDown={event => {
                  if (event.key === "ArrowLeft") {
                    event.preventDefault();

                    setMembersWidth(width =>
                      limitWidth(width + 10)
                    );
                  } else if (
                    event.key === "ArrowRight"
                  ) {
                    event.preventDefault();

                    setMembersWidth(width =>
                      limitWidth(width - 10)
                    );
                  }
                }}
              />

              <div
                className={styles.membersPanel}
                style={{ width: membersWidth }}
              >
                <ServerMembersBar
                  members={serverMembers}
                  loading={membersLoading}
                  error={membersError}
                />
              </div>
            </>
          )}
      </div>
    </div>
  );
}

function getServerVoiceChannels(token: string, id: number): any {
  throw new Error("Function not implemented.");
}


function createServerVoiceChannel(token: string, serverId: number, name: string) {
  throw new Error("Function not implemented.");
}
