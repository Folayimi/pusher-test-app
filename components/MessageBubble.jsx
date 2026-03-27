'use client';

import { useState } from 'react';

export default function MessageBubble({ message, isOwnMessage, onDelete, onEdit }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.message);
  
  const time = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });
  
  const handleEdit = () => {
    if (editText.trim() && editText !== message.message) {
      onEdit?.(message.id, editText);
    }
    setIsEditing(false);
  };
  
  if (isEditing) {
    return (
      <div className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-2`}>
        <div className="flex items-center gap-2 max-w-[70%]">
          <input
            type="text"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleEdit()}
            className="flex-1 px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
          <button
            onClick={handleEdit}
            className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
          >
            Save
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div
      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-2 animate-slide-in`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`max-w-[70%] ${isOwnMessage ? 'order-1' : 'order-0'}`}>
        <div className="flex items-end gap-1">
          {!isOwnMessage && (
            <div className="text-xs text-gray-500 mb-1">
              {message.senderName}
            </div>
          )}
          <div
            className={`px-3 py-2 rounded-lg ${
              isOwnMessage
                ? 'bg-blue-500 text-white rounded-br-none'
                : 'bg-gray-100 text-gray-900 rounded-bl-none'
            }`}
          >
            <p className="text-sm break-words">{message.message}</p>
            <div className={`text-xs mt-1 ${isOwnMessage ? 'text-blue-100' : 'text-gray-500'}`}>
              {time}
              {message.status === 'sending' && ' (sending...)'}
              {message.status === 'error' && ' (failed)'}
            </div>
          </div>
          {isOwnMessage && isHovered && !isEditing && (
            <div className="flex gap-1">
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs text-gray-500 hover:text-blue-500"
              >
                Edit
              </button>
              <button
                onClick={() => onDelete?.(message.id)}
                className="text-xs text-gray-500 hover:text-red-500"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}