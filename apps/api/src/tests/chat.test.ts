import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  chatLinkPreviewSchema,
  chatMediaSignatureSchema,
  sendMessageSchema,
} from '@fitpro/validation';
import { ChatMessageType } from '@fitpro/constants';
import { isPrivateIpAddress, isSafePublicUrl } from '../modules/chat/link-preview.service.js';
import { isConversationParticipant } from '../modules/chat/chat.controller.js';

describe('Chat message validation', () => {
  it('accepts text, voice, video, image, and plan messages', () => {
    assert.equal(
      sendMessageSchema.safeParse({ messageType: ChatMessageType.TEXT, text: 'Great lift!' }).success,
      true
    );
    assert.equal(
      sendMessageSchema.safeParse({
        messageType: ChatMessageType.VOICE,
        attachmentUrl: 'https://res.cloudinary.com/demo/video/upload/v1/voice.webm',
        durationSec: 18,
      }).success,
      true
    );
    assert.equal(
      sendMessageSchema.safeParse({
        messageType: ChatMessageType.VIDEO,
        attachmentUrl: 'https://res.cloudinary.com/demo/video/upload/v1/form.mp4',
      }).success,
      true
    );
    assert.equal(
      sendMessageSchema.safeParse({
        messageType: ChatMessageType.IMAGE,
        attachmentUrl: 'https://res.cloudinary.com/demo/image/upload/v1/meal.jpg',
      }).success,
      true
    );
    assert.equal(
      sendMessageSchema.safeParse({
        messageType: ChatMessageType.PLAN,
        planAttachment: { planType: 'workout', planId: '671234567890abcdef123456', assignToClient: true },
      }).success,
      true
    );
  });

  it('rejects empty text, missing media URL, and javascript: URLs', () => {
    assert.equal(
      sendMessageSchema.safeParse({ messageType: ChatMessageType.TEXT, text: '   ' }).success,
      false
    );
    assert.equal(
      sendMessageSchema.safeParse({ messageType: ChatMessageType.VOICE }).success,
      false
    );
    assert.equal(
      sendMessageSchema.safeParse({
        messageType: ChatMessageType.IMAGE,
        attachmentUrl: 'javascript:alert(1)',
      }).success,
      false
    );
    assert.equal(
      chatLinkPreviewSchema.safeParse({ url: 'ftp://example.com/file' }).success,
      false
    );
    assert.equal(
      chatMediaSignatureSchema.safeParse({ conversationId: 'abc', kind: 'exe' }).success,
      false
    );
  });
});

describe('Link preview SSRF protection', () => {
  it('blocks private, loopback, and link-local IP addresses', () => {
    for (const ip of ['127.0.0.1', '10.0.0.5', '172.16.0.1', '192.168.1.10', '169.254.169.254', '::1', '::ffff:127.0.0.1']) {
      assert.equal(isPrivateIpAddress(ip), true, `Expected ${ip} to be blocked`);
    }
    assert.equal(isPrivateIpAddress('8.8.8.8'), false);
  });

  it('allows public https URLs and rejects localhost / non-http schemes', () => {
    assert.equal(isSafePublicUrl('https://www.youtube.com/watch?v=abc'), true);
    assert.equal(isSafePublicUrl('http://localhost:4000/health'), false);
    assert.equal(isSafePublicUrl('http://127.0.0.1:3000'), false);
    assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data/'), false);
    assert.equal(isSafePublicUrl('file:///etc/passwd'), false);
  });
});

describe('Conversation participant guard', () => {
  it('allows only trainerId or clientId', () => {
    const conv = { trainerId: 't1', clientId: 'c1' } as any;
    assert.equal(isConversationParticipant(conv, 't1'), true);
    assert.equal(isConversationParticipant(conv, 'c1'), true);
    assert.equal(isConversationParticipant(conv, 'intruder'), false);
  });
});
