import { HttpStatus } from '@nestjs/common';
import { ProblemDetailsFilter } from '../src/common/filters/problem-details.filter';

describe('ProblemDetailsFilter', () => {
  let filter: ProblemDetailsFilter;

  beforeEach(() => {
    filter = new ProblemDetailsFilter();
  });

  it('should be defined', () => {
    expect(filter).toBeDefined();
  });

  it('should format HttpExceptions as RFC 7807', () => {
    const mockJson = jest.fn();
    const mockContentType = jest.fn().mockReturnValue({ json: mockJson });
    const mockStatus = jest.fn().mockReturnValue({
      contentType: mockContentType,
      json: mockJson,
    });
    const mockResponse = {
      status: mockStatus,
      contentType: mockContentType,
    };
    const mockRequest = { url: '/api/v1/test', method: 'GET' };

    const mockHost = {
      switchToHttp: () => ({
        getResponse: () => mockResponse,
        getRequest: () => mockRequest,
      }),
    } as any;

    const exception = new Error('Database connection failed');
    filter.catch(exception, mockHost);

    expect(mockStatus).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(mockContentType).toHaveBeenCalledWith('application/problem+json');
    expect(mockJson).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'https://tools.ietf.org/html/rfc7807',
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        instance: '/api/v1/test',
      })
    );
  });
});
